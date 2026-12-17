
import { shortVersion } from '../lib/results'
import { test as t2, expect as e2 } from 'vitest'
t2('shortVersion keeps just the number', () => {
  e2(shortVersion('bearer version 2.1.3, build 668f5df')).toBe('2.1.3')
  e2(shortVersion('Version: 0.77.0')).toBe('0.77.0')
  e2(shortVersion(undefined)).toBe('')
})
