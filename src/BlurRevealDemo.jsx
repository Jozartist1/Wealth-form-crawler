import BlurRevealText from './BlurRevealText';

export default function BlurRevealDemo() {
  return (
    <main style={{ minHeight: '220vh', background: '#0b0b0c', color: '#f5f5f6' }}>
      <div style={{ height: '40vh' }} />

      {/*
        Example usage inside another React component:
        <BlurRevealText
          text="Your paragraph here..."
          className="my-section"
          stagger={0.04}
          blurAmount={7}
          duration={1}
        />
      */}
      <BlurRevealText
        text="Placeholder copy for testing a subtle, premium blur-on-scroll reveal interaction with GSAP ScrollTrigger."
        className="demo-blur-reveal"
        stagger={0.04}
        blurAmount={7}
        duration={1}
      />

      <div style={{ height: '60vh' }} />
    </main>
  );
}
