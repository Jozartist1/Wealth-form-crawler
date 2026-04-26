import { useLayoutEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './BlurRevealText.css';

gsap.registerPlugin(ScrollTrigger);

/**
 * BlurRevealText
 * Minimal, reusable blur-on-scroll text reveal.
 *
 * Props API:
 * - text: string content rendered as word spans
 * - className: optional class to style the root container
 * - stagger: delay between each word animation (seconds)
 * - blurAmount: starting blur in px
 * - duration: tween duration (seconds)
 */
export default function BlurRevealText({
  text = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.',
  className = '',
  stagger = 0.035,
  blurAmount = 6,
  duration = 0.9,
}) {
  const rootRef = useRef(null);

  // Memoize split words so rerenders don't recreate the array unless text changes.
  const words = useMemo(() => text.trim().split(/\s+/), [text]);

  useLayoutEffect(() => {
    if (!rootRef.current) return undefined;

    // Scope all selectors/animations to this component instance.
    const ctx = gsap.context(() => {
      const wordNodes = gsap.utils.toArray('.blur-word');

      // Initial state: gently blurred + slightly dimmed for a premium subtle reveal.
      gsap.set(wordNodes, {
        filter: `blur(${blurAmount}px)`,
        opacity: 0.4,
      });

      // Animate words to crisp text as the user scrolls through this section.
      gsap.to(wordNodes, {
        filter: 'blur(0px)',
        opacity: 1,
        stagger,
        duration,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top 82%',
          end: 'bottom 42%',
          scrub: 0.7,
        },
      });
    }, rootRef);

    // Cleanup GSAP + ScrollTrigger when unmounting or when props change.
    return () => ctx.revert();
  }, [stagger, blurAmount, duration, words.length]);

  return (
    <section ref={rootRef} className={`blur-reveal ${className}`.trim()}>
      <p className="blur-line" aria-label={text}>
        {words.map((word, i) => (
          <span key={`${word}-${i}`} className="blur-word">
            {word}{' '}
          </span>
        ))}
      </p>
    </section>
  );
}
