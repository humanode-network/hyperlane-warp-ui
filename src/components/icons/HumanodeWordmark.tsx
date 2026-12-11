import markup from '../../images/logos/humanode-wordmark.svg?inline';

// Humanode's wordmark, drawn inline from its file, so that it takes the text colour
// (currentColor) and follows the theme like text. Sized by its width; the height follows.
export function HumanodeWordmark({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
