// "01  Experience": a quiet index number, then the section title.
// The number is decorative, so screen readers only hear the title.
export default function SectionHeading({ index, children }) {
  return (
    <h2 className="type-section-label flex items-baseline gap-3 sm:text-[22px]">
      <span aria-hidden="true" className="type-section-index">
        {index}
      </span>
      <span>{children}</span>
    </h2>
  );
}
