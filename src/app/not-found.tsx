import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="not-found">
      <h1>Page not found</h1>
      <p>There is nothing at this address.</p>
      <Link href="/home" className="btn">
        Back to the homepage
      </Link>
    </main>
  )
}
