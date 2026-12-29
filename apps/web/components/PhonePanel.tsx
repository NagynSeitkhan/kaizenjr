import { formatUserDateTime as formatDate } from "@course-dashboard/shared";
import { AppLinks, PhoneLink } from "@/components/PhoneLink";
import { GUESSES } from "@/lib/nights";
import type { Heard } from "@/lib/phone";

export function PhonePanel({ phone, bedtime, usual, app }: { phone: { key: string | null; sleep: Heard | null; wake: Heard | null; widget: Heard | null; steps: Heard | null; pay: Heard | null; kaspi: Heard | null; bank: Heard | null; shot: Heard | null }; bedtime: boolean; usual: number; app: string }) {
  const { key } = phone;
  return (
    <section className="panel" aria-labelledby="phone">
      <h2 id="phone">Your iPhone</h2>
      <p className="sub">Sleep Focus can put the squad to bed and count how long you slept. It can also send your steps, which apps you open, when you take a screenshot and what you pay, and there’s a widget for your home screen.</p>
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
            <dt>Bank messages</dt>
            <dd>{phone.bank ? `Last heard ${formatDate(new Date(phone.bank.at))}. ${phone.bank.said}` : "Nothing from your iPhone yet."}</dd>
            <dt>Kaspi</dt>
            <dd>{phone.kaspi ? `Last heard ${formatDate(new Date(phone.kaspi.at))}. ${phone.kaspi.said}` : "Nothing from your iPhone yet."}</dd>
            <dt>Screenshots</dt>
            <dd>{phone.shot ? `${formatDate(new Date(phone.shot.at))}. ${phone.shot.said}` : "Nothing from your iPhone yet."}</dd>
            <dt>Apps</dt>
            <dd>{app || "Nothing from your iPhone yet."}</dd>
            <dt>Widget</dt>
            <dd>{phone.widget ? "Connected" : "Not added yet."}</dd>
          </dl>
          <form method="POST" action="/api/settings/sleep" className="usual">
            <label>
              I usually fall asleep
              <select className="field" name="usual" defaultValue={usual} key={usual}>
                {GUESSES.map(([minutes, name]) => (
                  <option key={minutes} value={minutes}>
                    {name[0].toLowerCase() + name.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn plain">Save</button>
            <p className="sub">Your phone can’t tell when you fall asleep, so this is taken off every night. You can correct a night on Today in the morning.</p>
          </form>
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
            <summary>Set up the app counter</summary>
            <p className="sub">Try it with one app first. It saves the app’s name and the time, nothing else.</p>
            <ol className="steps">
              <li>Open this page on your iPhone, pick the app below and copy the link for “opened”.</li>
              <li>In the Shortcuts app, make a new shortcut and add “Get Contents of URL”. Tap the grey “URL” and paste the link. You don’t need anything else in it.</li>
              <li>Tap Automation in the shortcut and choose App, your app, and “Is Opened”. If you see “Confirm Before Run”, turn it off.</li>
              <li>If this app already starts your steps, you can add the block to that shortcut instead.</li>
              <li>Open the app. “Apps” on this page should show it.</li>
              <li>For the minutes, make one more shortcut with the link for “closed” and “Is Closed”. Without it only the opens are counted.</li>
            </ol>
            <AppLinks secret={key} />
          </details>
          <details className="fold">
            <summary>Set up Apple Pay</summary>
            <p className="sub">This works when you hold your iPhone to a terminal in a shop. Paying inside an app or on a website doesn’t start it, and neither do QR payments and transfers. Your bank’s messages can bring those, that’s the next one.</p>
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
            <summary>Set up your bank’s messages</summary>
            <p className="sub">This needs iOS 27, and it catches what you pay inside apps, like food and taxis. When your bank sends a message about a payment, the shop and the amount go to the Money page. The message itself, your card and your balance aren’t saved. A payment in a shop comes from Apple Pay too, but it’s counted once.</p>
            <ol className="steps">
              <li>Open this page on your iPhone and copy the link.</li>
              <li>In the Shortcuts app, make a new shortcut. Tap Automation in it, choose Notification and pick your bank’s app. If you can add a filter for the message, write <b>₸</b> there. Then sign-in codes never leave your phone.</li>
              <li>Add “Get Contents of URL” and paste the link. Tap the small arrow, set Method to POST and Request Body to JSON.</li>
              <li>Add a new field of the kind Text. Its key is <b>title</b>. For its value tap the word Text, pick the notification above the keyboard (it may be called “Shortcut Input”), then tap it and choose Title.</li>
              <li>Add a second one. Its key is <b>text</b>, and its value is the same notification with Body.</li>
              <li>If you see “Confirm Before Run”, turn it off, and check that Automation is on.</li>
              <li>After your next order, look at “Bank messages” on this page. If it says that it didn’t understand one, show that line to Claude. The numbers in it are hidden, but a name can be there.</li>
            </ol>
            <p className="sub">This is new in iOS 27, and some people say that it misses a message now and then. So have a look at the Money page sometimes.</p>
            <div className="row">
              <PhoneLink secret={key} what="bank">
                Copy link for bank messages
              </PhoneLink>
            </div>
          </details>
          <details className="fold">
            <summary>Set up Kaspi</summary>
            <p className="sub">This needs iOS 27. When Kaspi sends you a message about money, the amount and the name go to the Money page. The message itself and your balance aren’t saved. Kaspi sends none for QR payments, bills, orders in its shop and transfers to other Kaspi clients, so those stay by hand.</p>
            <ol className="steps">
              <li>In the Kaspi.kz app, turn on push messages in its settings. In the iPhone’s Settings, under Notifications, Kaspi.kz has to show previews, and it can’t be locked with Face ID by the iPhone itself.</li>
              <li>Open this page on your iPhone and copy the link.</li>
              <li>In the Shortcuts app, make a new shortcut. Tap Automation in it, choose Notification and pick Kaspi.kz. If you can filter by text, write <b>₸</b> there. Then sign-in codes and most ads never leave your phone.</li>
              <li>Add “Get Contents of URL” and paste the link. Tap the small arrow, set Method to POST and Request Body to JSON.</li>
              <li>Add a new field of the kind Text. Its key is <b>text</b>. For its value tap the word Text and pick the Notification above the keyboard. It may be called “Shortcut Input”.</li>
              <li>If you see “Confirm Before Run”, turn it off, and check that Automation is on.</li>
              <li>Wait for the next message about money, then look at “Kaspi” on this page. If it says that it didn’t understand one, show that line to Claude. The numbers in it are hidden, but a name can be there.</li>
            </ol>
            <div className="row">
              <PhoneLink secret={key} what="kaspi">
                Copy link for Kaspi
              </PhoneLink>
            </div>
          </details>
          <details className="fold">
            <summary>Set up the screenshot graveyard</summary>
            <p className="sub">This needs iOS 27. It only says that you took a screenshot, never what’s on it.</p>
            <ol className="steps">
              <li>Open this page on your iPhone and copy the link.</li>
              <li>In the Shortcuts app, make a new shortcut and add “Get Contents of URL”. Tap the grey “URL” and paste the link. You don’t need anything else in it.</li>
              <li>Tap Automation in the shortcut and choose Screenshot. If you see “Confirm Before Run”, turn it off.</li>
              <li>Take a screenshot. “Screenshots” on this page should show it.</li>
            </ol>
            <div className="row">
              <PhoneLink secret={key} what="screenshot">
                Copy link for screenshots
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
            <p className="sub">Anyone with this link can see your tasks for today, put the squad to bed, and add steps, app opens, screenshots or payments. They can’t see your payments. Still, keep it to yourself. If it got out, make a new one. The old one stops working right away.</p>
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
