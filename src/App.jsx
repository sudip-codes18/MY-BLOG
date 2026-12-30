import { useEffect, useState } from 'react'
import { createClient } from '@sanity/client'
import { createImageUrlBuilder } from '@sanity/image-url'
import { PortableText } from '@portabletext/react'
import './App.css'

const client = createClient({
  projectId: 'znd922gr',
  dataset: 'production',
  useCdn: false,
  apiVersion: '2026-01-01',
})

const builder = createImageUrlBuilder(client)
const urlFor = (source) => builder.image(source)

const portableTextComponents = {
  types: {
    image: ({ value }) => {
      if (!value?.asset?._ref) return null
      return (
        <img
          src={urlFor(value).width(900).auto('format').url()}
          alt={value.alt || 'Blog image'}
          className="article-inline-img"
        />
      )
    },
  },
}

function formatShortDate(dateString) {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  })
}

export default function App() {
  const [posts, setPosts] = useState([])
  const [selectedPost, setSelectedPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Theme state (defaults to dark, remembers user choice)
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  useEffect(() => {
    const query = `*[_type == "post"] | order(publishedAt desc) {
      _id,
      title,
      description,
      category,
      mainImage,
      content,
      publishedAt,
      views
    }`

    client
      .fetch(query)
      .then((data) => {
        setPosts(data)
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setError('Could not load posts. Check your projectId and CORS origins.')
        setLoading(false)
      })
  }, [])

  const postsByYear = posts.reduce((groups, post) => {
    const year = post.publishedAt
      ? new Date(post.publishedAt).getFullYear()
      : 'Draft'
    if (!groups[year]) groups[year] = []
    groups[year].push(post)
    return groups
  }, {})

  const sortedYears = Object.keys(postsByYear).sort((a, b) => b - a)

  const handleOpenPost = async (post) => {
    setSelectedPost(post)

    try {
      const res = await fetch('/api/view', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: post._id }),
      })

      if (!res.ok) return
      const data = await res.json()

      setSelectedPost((prev) =>
        prev && prev._id === post._id ? { ...prev, views: data.views } : prev
      )
      setPosts((prev) =>
        prev.map((p) => (p._id === post._id ? { ...p, views: data.views } : p))
      )
    } catch (err) {
      console.error('Could not increment views:', err)
    }
  }

  const ThemeButton = () => (
    <button
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label="Toggle light and dark theme"
    >
      {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
    </button>
  )

  if (selectedPost) {
    return (
      <div className="page">
        <div className="top-bar">
          <button className="back-btn" onClick={() => setSelectedPost(null)}>
            ← Back to all posts
          </button>
          <ThemeButton />
        </div>

        <article className="article-view">
          <h1 className="article-title">{selectedPost.title}</h1>
          <div className="meta-row">
            <span>{formatShortDate(selectedPost.publishedAt)}</span>
            <span>•</span>
            <span>{selectedPost.views ?? 0} views</span>
            {selectedPost.category && (
              <>
                <span>•</span>
                <span>{selectedPost.category}</span>
              </>
            )}
          </div>

          {selectedPost.mainImage && (
            <img
              src={urlFor(selectedPost.mainImage).width(1000).auto('format').url()}
              alt={selectedPost.title}
              className="article-cover"
            />
          )}

          <div className="article-body">
            {selectedPost.content ? (
              <PortableText
                value={selectedPost.content}
                components={portableTextComponents}
              />
            ) : (
              <p>{selectedPost.description}</p>
            )}
          </div>
        </article>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="site-header">
        <h1>Blog</h1>
        <ThemeButton />
      </header>

      {loading && <p className="status-text">Loading posts...</p>}
      {error && <p className="status-text error">{error}</p>}

      {!loading && !error && posts.length === 0 && (
        <p className="status-text">
          No published posts yet. Add and publish a post in Sanity Studio!
        </p>
      )}

      {sortedYears.map((year) => (
        <section key={year} className="year-section">
          <div className="year-header">
            <span className="year-label">{year}</span>
            <div className="year-line" />
          </div>

          <div className="post-list">
            {postsByYear[year].map((post) => (
              <article
                key={post._id}
                className="post-card"
                onClick={() => handleOpenPost(post)}
              >
                <div className="thumb-wrap">
                  {post.mainImage ? (
                    <img
                      src={urlFor(post.mainImage).width(440).height(260).auto('format').url()}
                      alt={post.title}
                      className="post-thumb"
                    />
                  ) : (
                    <div className="thumb-placeholder">No Image</div>
                  )}
                </div>

                <div className="post-info">
                  <h2 className="post-title">{post.title}</h2>
                  {post.description && (
                    <p className="post-desc">{post.description}</p>
                  )}
                  <div className="meta-row">
                    <span>{formatShortDate(post.publishedAt)}</span>
                    <span>•</span>
                    <span>{post.views ?? 0} views</span>
                    {post.category && (
                      <>
                        <span>•</span>
                        <span>{selectedPost?.category || post.category}</span>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}