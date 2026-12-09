"use client";

export default function PrintButton({ className = "btn btn-sm" }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      Print poster
    </button>
  );
}
