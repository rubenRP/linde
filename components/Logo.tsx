type Props = {
  className?: string;
  size?: number;
  title?: string;
};

export function Logo({ className, size = 38, title = "Linde" }: Props) {
  return (
    <svg
      aria-label={title}
      className={className}
      height={size}
      role="img"
      viewBox="0 0 512 512"
      width={size}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect fill="#d85a38" height="512" rx="104" width="512" />
      <path
        d="M10 196h136M352 10v136"
        stroke="#ffffff"
        strokeDasharray="2 38"
        strokeLinecap="round"
        strokeOpacity="0.45"
        strokeWidth="16"
      />
      <g transform="rotate(-2 256 256)">
        <path
          d="M170 112h104v214h136v88H170z"
          fill="none"
          stroke="#ffffff"
          strokeLinejoin="round"
          strokeWidth="34"
        />
        <g fill="#d85a38">
          <circle cx="170" cy="112" r="9" />
          <circle cx="274" cy="112" r="9" />
          <circle cx="274" cy="326" r="9" />
          <circle cx="410" cy="326" r="9" />
          <circle cx="410" cy="414" r="9" />
          <circle cx="170" cy="414" r="9" />
        </g>
      </g>
    </svg>
  );
}
