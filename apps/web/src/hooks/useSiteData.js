import {useEffect,useState} from 'react';
import {apiRequest} from '../lib/api.js';
export default function useSiteData () {
  const [posts, setPosts] = useState([])
  const [settings, setSettings] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    const controller=new AbortController()
    Promise.allSettled([
      apiRequest('/api/posts?limit=6',{signal:controller.signal}).then(data => { if (active) setPosts(data.items || []) }),
      apiRequest('/api/site',{signal:controller.signal}).then(data => { if (active) setSettings(data.settings || {}) })
    ]).then(results => {
      if (!active) return
      setLoading(false)
      if (results.some(result => result.status === 'rejected')) setError('Some content could not be loaded. Please refresh to try again.')
    })
    return () => { active = false;controller.abort() }
  }, [])
  return { posts, settings, error, loading }
}
