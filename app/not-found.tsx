import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-sm text-center">
        <p className="eyebrow">404</p>
        <h1 className="display mt-2 text-[32px]">Nothing at this address.</h1>
        <p className="mt-2 text-[13px] text-muted">
          The order code may be wrong, or this shop is not accepting orders.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/" className="btn">Home</Link>
          <Link href="/s/sharma-xerox" className="btn btn-primary">Order a print</Link>
        </div>
      </div>
    </main>
  );
}
