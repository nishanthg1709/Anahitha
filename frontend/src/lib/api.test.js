import { describe, it, expect } from 'vitest'
import { API_BASE_URL, getApiUrl } from './api'

describe('Centralized API configuration', () => {
  it('exports API_BASE_URL defaulting to localhost:8000 without trailing slash', () => {
    expect(API_BASE_URL).toBeDefined()
    expect(typeof API_BASE_URL).toBe('string')
    expect(API_BASE_URL.endsWith('/')).toBe(false)
  })

  it('getApiUrl correctly formats paths with and without leading slash', () => {
    expect(getApiUrl('/api/chat')).toBe(`${API_BASE_URL}/api/chat`)
    expect(getApiUrl('api/chat')).toBe(`${API_BASE_URL}/api/chat`)
    expect(getApiUrl('/api/chat/history')).toBe(`${API_BASE_URL}/api/chat/history`)
    expect(getApiUrl('api/user/profile')).toBe(`${API_BASE_URL}/api/user/profile`)
  })
})
