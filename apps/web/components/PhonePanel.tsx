import { formatUserDateTime as formatDate } from "@course-dashboard/shared";
import { PhoneLink } from "@/components/PhoneLink";
import type { Heard } from "@/lib/phone";

export function PhonePanel({ phone, bedtime }: { phone: { key: string | null; sleep: Heard | null; wake: Heard | null; widget: Heard | null }; bedtime: boolean }) {
  const { key } = phone;
  return (
    <section className="panel" aria-labelledby="phone">
      <h2 id="phone">Your iPhone</h2>
      <p className="sub">Sleep Focus can put the squad to bed and count how long you slept. There’s also a widget for your home screen.</p>
      {!key ? (
        <form method="POST" action="/api/settings/phone" className="row">
          <button className="btn" name="do" value="new">
            Make my private link
          </button>
        </form>
      ) : (
        <>
          {!bedtime && (
            <p className="sub">
              First <a href="/fun/habit-pet.html#bed">set a bedtime</a>, so the squad knows when it’s night.
            </p>
          )}
          <dl>
            <dt>Sleep Focus turned on</dt>
            <dd>{phone.sleep ? `${formatDate(new Date(phone.sleep.at))}. ${phone.sleep.said}` : "Nothing from your iPhone yet."}</dd>
            <dt>Sleep Focus turned off</dt>
            <dd>{phone.wake ? `${formatDate(new Date(phone.wake.at))}. ${phone.wake.said}` : "Nothing from your iPhone yet."}</dd>
            <dt>Widget</dt>
            <dd>{phone.widget ? "Connected" : "Not added yet."}</dd>
          </dl>
          <details className="fold">
            <summary>Set up Sleep Focus</summary>
            <ol className="steps">
              <li>Open this page on your iPhone and copy the first link.</li>
              <li>In the Shortcuts app, open Automation, tap the plus and choose Sleep, “Is Turned On” only.</li>
              <li>If it asks what you want your shortcut to do, you don’t have to describe anything. Add an action yourself (“Add Action” or “Edit”), search for “Get Contents of URL” and pick it.</li>
              <li>Tap the grey “URL” in it, paste the link and save.</li>
              <li>Let it run by itself: turn off “Confirm Before Run”, or pick “Run Immediately” on an older iPhone. If you see “Allow Running When Locked” under Privacy, turn that on too.</li>
              <li>Do it all again with the second link and “Is Turned Off”.</li>
            </ol>
            <div className="row">
              <PhoneLink secret={key} what="sleep">
                Copy link for “on”
              </PhoneLink>
              <PhoneLink secret={key} what="wake">
                Copy link for “off”
              </PhoneLink>
            </div>
          </details>
          <details className="fold">
            <summary>Set up the widget</summary>
            <ol className="steps">
              <li>Get the free app Scriptable from the App Store.</li>
              <li>Copy the widget here, then tap the plus in Scriptable, paste it and name it Dashboard.</li>
              <li>Hold your home screen, add a Scriptable widget, then hold the widget, tap Edit Widget and pick Dashboard as the script.</li>
            </ol>
            <div className="row">
              <PhoneLink secret={key} what="widget">
                Copy the widget
              </PhoneLink>
            </div>
          </details>
          <details className="fold">
            <summary>Change or turn off the link</summary>
            <p className="sub">Anyone with this link can see your tasks for today and put the squad to bed, so keep it to yourself. If it got out, make a new one. The old one stops working right away.</p>
            <form method="POST" action="/api/settings/phone" className="row">
              <button className="btn plain" name="do" value="new">
                Make a new link
              </button>
              <button className="btn plain" name="do" value="off">
                Turn it off
              </button>
            </form>
          </details>
        </>
      )}
    </section>
  );
}
