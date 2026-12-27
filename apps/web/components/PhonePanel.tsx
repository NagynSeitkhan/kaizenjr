import { formatUserDateTime as formatDate } from "@course-dashboard/shared";
import { PhoneLink } from "@/components/PhoneLink";
import type { Heard } from "@/lib/phone";

export function PhonePanel({ phone, bedtime }: { phone: { key: string | null; sleep: Heard | null; wake: Heard | null; widget: Heard | null; steps: Heard | null; pay: Heard | null }; bedtime: boolean }) {
  const { key } = phone;
  return (
    <section className="panel" aria-labelledby="phone">
      <h2 id="phone">Your iPhone</h2>
      <p className="sub">Sleep Focus can put the squad to bed and count how long you slept. It can also send your steps and what you pay with Apple Pay, and there’s a widget for your home screen.</p>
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
            <dt>Steps</dt>
            <dd>{phone.steps ? `${formatDate(new Date(phone.steps.at))}. ${phone.steps.said}` : "Nothing from your iPhone yet."}</dd>
            <dt>Apple Pay</dt>
            <dd>{phone.pay ? `Last heard ${formatDate(new Date(phone.pay.at))}.${phone.pay.said.startsWith("No amount") ? " No amount came with it." : ""}` : "Nothing from your iPhone yet."}</dd>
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
            <summary>Set up steps</summary>
            <p className="sub">The iPhone keeps health data closed while it’s locked. So it sends your steps when you open an app you use a lot, like Instagram.</p>
            <ol className="steps">
              <li>Open this page on your iPhone and copy the link.</li>
              <li>In the Shortcuts app, make a new shortcut and add “Find Health Samples”. Set Type to Steps and Start Date to “is today”. Leave the limit off.</li>
              <li>Add “Calculate Statistics” and set it to Sum. It should take the health samples by itself.</li>
              <li>Add “Get Contents of URL” and paste the link. Tap the small arrow, set Method to POST and Request Body to JSON.</li>
              <li>Add a new field of the kind Text. Its key is <b>steps</b>. For its value tap the word Text, then “Select Variable” above the keyboard, and pick the result of the sum.</li>
              <li>Tap play to try it, and allow it to read your steps. It should answer with your number.</li>
              <li>Now it needs something that starts it. Tap Automation in the shortcut and choose App, the app you use a lot, and “Is Opened”. The first block should say “When Instagram is Opened”. If you see “Confirm Before Run”, turn it off. Before iOS 27 this is in the Automation tab: tap the plus, choose App and “Run Immediately”, and pick your shortcut.</li>
              <li>Close that app, wait a minute and open it again. The time next to Steps on this page should be new. If you have an Apple Watch too, compare the number with the Health app: if it’s much too high, add the filter “Source” and pick only one of them.</li>
            </ol>
            <div className="row">
              <PhoneLink secret={key} what="steps">
                Copy link for steps
              </PhoneLink>
            </div>
          </details>
          <details className="fold">
            <summary>Set up Apple Pay</summary>
            <p className="sub">This works for cards in your Wallet, when you pay with your iPhone. QR payments and transfers don’t come through, so write those on the Money page.</p>
            <ol className="steps">
              <li>Open this page on your iPhone and copy the link.</li>
              <li>In the Shortcuts app, open Automation, tap the plus and choose Wallet (it was called Transaction before). Pick your cards. If you see “Confirm Before Run”, turn it off, and if you see “Run Immediately”, choose it. Then make a new shortcut there.</li>
              <li>Add “Get Contents of URL” and paste the link. Tap the small arrow, set Method to POST and Request Body to JSON.</li>
              <li>Add a new field of the kind Text. Its key is <b>amount</b>. For its value tap the word Text, pick “Shortcut Input” above the keyboard, then tap it and choose Amount.</li>
              <li>Add a second one. Its key is <b>shop</b>, and its value is “Shortcut Input” with Merchant.</li>
              <li>Save it and buy something small. Then look at the Money page.</li>
            </ol>
            <div className="row">
              <PhoneLink secret={key} what="pay">
                Copy link for Apple Pay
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
            <p className="sub">Anyone with this link can see your tasks for today, put the squad to bed, and add steps or payments. They can’t see your payments. Still, keep it to yourself. If it got out, make a new one. The old one stops working right away.</p>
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
