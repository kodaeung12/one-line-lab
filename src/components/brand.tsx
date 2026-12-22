import { siOpenai, siClaude, siNaver, siGoogle, siGooglegemini } from 'simple-icons';
import { sitePath } from '@/lib/site';
export function Model({ name }: { name: string }) {
  const logo =
    name === 'ChatGPT'
      ? siOpenai
      : name === 'Claude'
        ? siClaude
        : name === 'Gemini'
          ? siGooglegemini
          : name.startsWith('네이버')
            ? siNaver
            : siGoogle;
  return (
    <span className="model">
      {logo === siGoogle ? (
        <svg aria-hidden viewBox="0 0 24 24">
          <path
            fill="#4285f4"
            d="M23.52 12.27c0-.85-.08-1.67-.22-2.46H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.9c2.27-2.1 3.56-5.18 3.56-8.81Z"
          />
          <path
            fill="#34a853"
            d="M12 24c3.24 0 5.96-1.08 7.95-2.92l-3.9-3.01c-1.07.72-2.44 1.15-4.05 1.15-3.13 0-5.78-2.11-6.73-4.95H1.24v3.1A12 12 0 0 0 12 24Z"
          />
          <path
            fill="#fbbc05"
            d="M5.27 14.27a7.22 7.22 0 0 1 0-4.54v-3.1H1.24a12.04 12.04 0 0 0 0 10.74z"
          />
          <path
            fill="#ea4335"
            d="M12 4.78c1.76 0 3.34.6 4.58 1.79l3.43-3.44A11.53 11.53 0 0 0 12 0 12 12 0 0 0 1.24 6.63l4.03 3.1A7.13 7.13 0 0 1 12 4.78Z"
          />
        </svg>
      ) : (
        <svg aria-hidden viewBox="0 0 24 24">
          <path fill={logo === siOpenai ? '#161a1c' : '#' + logo.hex} d={logo.path} />
        </svg>
      )}
      {name}
    </span>
  );
}
export function Illustration({ historical, index }: { historical: boolean; index: number }) {
  return (
    <span
      className="illustration"
      aria-hidden="true"
      style={{
        backgroundImage: 'url("' + sitePath(historical ? '/history.webp' : '/subjects.webp') + '")',
        backgroundPosition:
          (index % 3) * 50 + '% ' + Math.floor(index / 3) * (historical ? 100 : 50) + '%',
      }}
    />
  );
}
