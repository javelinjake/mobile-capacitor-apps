/** An ordinary link. The phone opens it in its own browser, and the village waits where it is. No address yet, no link. */
function OutsideLink({ words, url }: { words: string, url: string | undefined }) {
  const address = url?.trim()
  return address ? <a href={address} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center">{words}</a> : null
}

export function PrivacyLink() {
  return <OutsideLink words="Privacy policy" url={import.meta.env.VITE_PRIVACY_URL} />
}

/** The pages both stores want to be reachable from inside a game. */
export function OutsideLinks() {
  return (
    <div className="flex flex-wrap gap-x-5 empty:hidden">
      <PrivacyLink />
      <OutsideLink words="Terms of use" url={import.meta.env.VITE_TERMS_URL} />
      <OutsideLink words="Help and support" url={import.meta.env.VITE_SUPPORT_URL} />
    </div>
  )
}
