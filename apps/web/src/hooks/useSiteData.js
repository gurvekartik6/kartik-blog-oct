import {useEffect,useState} from 'react';
import {apiRequest} from '../lib/api.js';
export default function useSiteData () {
  const [posts, setPosts] = useState([])
  const [settings, setSettings] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    Promise.allSettled([
      apiRequest('/api/posts?limit=6').then(data => { if (active) setPosts(data.items || []) }),
      apiRequest('/api/site').then(data => { if (active) setSettings(data.settings || {}) })
    ]).then(results => {
      if (!active) return
      setLoading(false)
      if (results.some(result => result.status === 'rejected')) setError('Some content could not be loaded. Please refresh to try again.')
    })
    return () => { active = false }
  }, [])
  return { posts, settings, error, loading }
}
