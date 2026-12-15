import Image from "next/image";

/** The brand mark: the owner's YH monogram (gold frame, marble veins). The
 * favicon files in src/app are made from the same artwork. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <Image
      src="/site/logo-mark.png"
      alt=""
      width={256}
      height={256}
      loading="eager"
      className={className}
    />
  );
}

/**
 * Wordmark: the framed monogram beside "YANMERSAN" in spaced capitals with
 * "HOME" centred underneath. Read out as one word.
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={className}>
      <span className="sr-only">Yanmersanhome</span>
      <span aria-hidden="true" className="inline-flex items-center gap-[0.6em]">
        <LogoMark className="h-[2.1em] w-[2.1em] shrink-0 rounded-[3px] bg-white" />
        <span className="font-display inline-flex flex-col items-center leading-none">
          <span className="pl-[0.16em] tracking-[0.16em] sm:pl-[0.2em] sm:tracking-[0.2em]">
            YANMERSAN
          </span>
          <span className="mt-[0.35em] pl-[0.5em] text-[0.62em] tracking-[0.5em]">
            HOME
          </span>
        </span>
      </span>
    </span>
  );
}
