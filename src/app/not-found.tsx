import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#2B1233] text-[#FBEFE6] flex flex-col items-center justify-center px-5 text-center">
      <div className="max-w-lg space-y-5">
        <span className="inline-block border-2 border-[#B9A5F0] bg-[#B9A5F0] text-[#2B1233] px-3 py-1 text-xs font-bold uppercase">
          404 · Not Found
        </span>
        <h1 className="wf-h1 text-[#FBEFE6]">PAGE NOT FOUND.</h1>
        <p className="text-[1.0625rem] text-[#FBEFE6]/90">
          The workspace or page you requested does not exist.
        </p>
        <div className="flex flex-wrap justify-center gap-4 pt-2">
          <Link href="/" className="wf-btn-primary px-6 py-3 text-sm">
            Back to WaFlow Home
          </Link>
          <Link href="/login" className="wf-btn-outline-plum px-6 py-3 text-sm">
            Sign in to Console
          </Link>
        </div>
      </div>
    </div>
  );
}
