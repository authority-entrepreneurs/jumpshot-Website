// Full-bleed photo banner with dark gradient overlay, used at the top of every page.
// Optional `aside` puts something (e.g. a video) in a right-hand column; without
// it the hero renders exactly as before.
export default function PageHero({ image, eyebrow = 'Jumpshotz', title, tall = false, position = 'center center', aside, children }) {
  const copy = (
    <>
      <p className="eyebrow eyebrow--light">{eyebrow}</p>
      {tall ? <h1 className="page-hero__title page-hero__title--quote">{title}</h1> : <h1 className="page-hero__title">{title}</h1>}
      {children}
    </>
  );
  return (
    <section
      className={`page-hero ${tall ? 'page-hero--tall' : ''}`}
      style={{ backgroundImage: `url(${image})`, backgroundPosition: position }}
    >
      {aside ? (
        <div className="container page-hero__inner page-hero__inner--split">
          <div className="page-hero__copy">{copy}</div>
          <div className="page-hero__aside">{aside}</div>
        </div>
      ) : (
        <div className="container page-hero__inner">{copy}</div>
      )}
    </section>
  );
}
