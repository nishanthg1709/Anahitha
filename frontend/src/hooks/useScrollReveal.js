import { useEffect, useRef } from 'react'

/**
 * Premium Scroll Reveal Hook using IntersectionObserver and CSS classes.
 * - Supports observing single elements (.reveal-on-scroll) or coordinated groups (.reveal-group).
 * - Avoids initial-frame batching glitches by scheduling class addition via double requestAnimationFrame.
 * - Triggers once when entering viewport by default (no repeated re-trigger glitches).
 * - No arbitrary global fallback timer that prematurely marks off-screen elements.
 * - Respects prefers-reduced-motion and gracefully reveals in SSR / test environments.
 *
 * @param {Object} options
 * @param {number} [options.threshold=0.08] - Visibility threshold (0 to 1).
 * @param {string} [options.rootMargin='0px 0px -30px 0px'] - Viewport margin offset.
 * @param {boolean} [options.once=true] - Whether to unobserve after reveal.
 * @returns {React.RefObject} Ref to attach to the observed section/container.
 */
export function useScrollReveal(options = {}) {
  const containerRef = useRef(null)

  const {
    threshold = 0.08,
    rootMargin = '0px 0px -30px 0px',
    once = true,
  } = options

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // Immediately reveal in SSR, test environments (e.g. JSDOM), or if prefers-reduced-motion is active
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const hasIntersectionObserver =
      typeof window !== 'undefined' && 'IntersectionObserver' in window

    if (!hasIntersectionObserver || prefersReducedMotion) {
      container.classList.add('is-revealed')
      container.querySelectorAll('.reveal-on-scroll, .reveal-item, .reveal-group').forEach((el) => {
        el.classList.add('is-revealed')
      })
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            // Use double rAF to guarantee the browser paints initial state (opacity: 0) before transition
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                entry.target.classList.add('is-revealed')
                // If target is a reveal-group, also reveal its items
                entry.target.querySelectorAll('.reveal-item').forEach((item) => {
                  item.classList.add('is-revealed')
                })
              })
            })

            if (once) {
              observer.unobserve(entry.target)
            }
          } else if (!once) {
            entry.target.classList.remove('is-revealed')
            entry.target.querySelectorAll('.reveal-item').forEach((item) => {
              item.classList.remove('is-revealed')
            })
          }
        })
      },
      { threshold, rootMargin }
    )

    // Collect all elements to observe within this container:
    const targets = []
    if (
      container.classList.contains('reveal-group') ||
      container.classList.contains('reveal-on-scroll')
    ) {
      targets.push(container)
    }

    container
      .querySelectorAll('.reveal-group, .reveal-on-scroll')
      .forEach((el) => {
        if (!targets.includes(el)) {
          targets.push(el)
        }
      })

    // If container has neither class but contains reveal-item children, observe container as a group
    if (targets.length === 0 && container.querySelector('.reveal-item')) {
      container.classList.add('reveal-group')
      targets.push(container)
    }

    targets.forEach((target) => observer.observe(target))

    return () => {
      observer.disconnect()
    }
  }, [threshold, rootMargin, once])

  return containerRef
}
