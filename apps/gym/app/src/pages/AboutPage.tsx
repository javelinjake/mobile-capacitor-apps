import { AboutSettings, AppBar, ScreenContent } from '@ld/mobile-ui'
import { useNavigate } from 'react-router'

const PRIVACY = [
  { title: 'What Gym keeps', body: 'Your workouts, programmes, saved workouts, exercises, notes, settings and finder answers, including your bodyweight if you gave it. They are stored on this phone, in this app.' },
  { title: 'What leaves the phone', body: 'Nothing, unless you export a file. A backup or spreadsheet goes only where you send it. There is no account, and Gym has no ads, tracking or crash reports.' },
  { title: 'Alerts', body: 'Rest alerts and training reminders are set on the phone itself. No server sends them.' },
  { title: 'In a browser', body: 'Opening Gym on the web downloads the app from its web host, which sees a visit like any other. Your training is not part of it.' },
  { title: 'Phone backups', body: 'An iPhone or iPad backup may include Gym’s records. Android’s own backup leaves them out, so use Export backup before you change phone.' },
  { title: 'Deleting it', body: 'Delete a session from History. Deleting the app, or clearing its data, removes everything. There is no other copy to ask for.' },
]

export function AboutPage() {
  const navigate = useNavigate()
  return (
    <>
      <AppBar title="About and privacy" onHome={() => navigate('/')} onBack={() => navigate('/settings')} />
      <ScreenContent>
        <h1 className="headline">
          Your training.
          {' '}
          <span>Your phone.</span>
        </h1>
        <section className="drawing-frame border border-base-300 bg-base-100" aria-labelledby="privacy-heading">
          <div className="title-strip measure"><h2 id="privacy-heading">Privacy</h2></div>
          {PRIVACY.map(({ title, body }) => (
            <div key={title} className="border-b border-dashed border-base-300 p-4 last:border-b-0">
              <h3 className="font-bold">{title}</h3>
              <p className="mt-1">{body}</p>
            </div>
          ))}
        </section>
        <section className="drawing-frame mt-6 border border-base-300 bg-base-100" aria-labelledby="advice-heading">
          <div className="title-strip measure"><h2 id="advice-heading">The advice in Gym</h2></div>
          <p className="p-4">The library programmes, exercise guide, warm-ups and suggested weights are drafts. A qualified coach has not reviewed them yet. They are general information, not medical advice. If you have an injury or a health condition, ask a professional before you train.</p>
        </section>
        <div className="drawing-frame mt-6 border border-base-300 bg-base-100 p-4">
          <AboutSettings label="This app" links={[]} version={import.meta.env.VITE_APP_VERSION} build={import.meta.env.VITE_APP_BUILD} onOpen={() => {}} />
        </div>
      </ScreenContent>
    </>
  )
}
