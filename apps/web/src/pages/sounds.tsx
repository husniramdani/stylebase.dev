import { Button } from "../../registry/stylebase/ui/button"
import { Checkbox } from "../../registry/stylebase/ui/checkbox"
import { Switch } from "../../registry/stylebase/ui/switch"
import { playSound, type SoundName } from "../../registry/stylebase/lib/sounds"
import {
  CodeBlock,
  Example,
  Page,
  Prose,
  Section,
  SoundSwitch,
} from "@/components/docs"

const list: [SoundName, string][] = [
  ["press", "A soft tap, for buttons and menu items."],
  ["tick", "A dry tick, for switches, checkboxes, tabs, segments and options."],
  ["release", "A muted puff, for close, dismiss, remove and cancel."],
  ["page", "A short rising note, for links."],
  ["pulse", "A rounder note, for send, save, submit and invite."],
]

export default function SoundsPage() {
  return (
    <Page item="sounds">
      <Section title="Hear them">
        <Prose>
          <p>
            Each button plays its sound, whether sounds are on or not. Every
            sound is shorter than a fifth of a second and drawn with Web Audio,
            so there are no audio files to load.
          </p>
        </Prose>
        <div className="flex flex-col gap-2" data-sound-silent>
          {list.map(([name, text]) => (
            <div key={name} className="flex items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                className="w-20"
                onClick={() => playSound(name)}
              >
                {name}
              </Button>
              <span className="text-muted">{text}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Try them on components">
        <Prose>
          <p>
            Turn sounds on with the speaker in the header (or here), then use
            the controls below. Each picks its sound from its role and label.
          </p>
        </Prose>
        <div className="flex items-center gap-2 text-muted">
          <SoundSwitch /> Interaction sounds
        </div>
        <Example title="Controls">
          <Button>Save changes</Button>
          <Button variant="secondary">Duplicate</Button>
          <Button variant="ghost">Cancel</Button>
          <Switch label="Notifications" defaultChecked />
          <Checkbox label="Remember me" />
        </Example>
      </Section>

      <Section title="Use">
        <Prose>
          <p>
            Call <code>installInteractionSounds()</code> once at startup, and
            give people a toggle that calls <code>setSoundsEnabled()</code>.
            Sounds stay off until they turn them on, and the choice is kept in
            the browser.
          </p>
        </Prose>
        <CodeBlock>
          {`import { installInteractionSounds, setSoundsEnabled } from "@/lib/sounds"

installInteractionSounds()
// in your settings or header
setSoundsEnabled(true)`}
        </CodeBlock>
        <Prose>
          <ul>
            <li>
              <code>data-sound="tick"</code> on a control picks its sound;{" "}
              <code>data-sound="none"</code> keeps it quiet.
            </li>
            <li>
              <code>data-sound-silent</code> on a container keeps everything
              inside quiet, such as a long table of checkboxes.
            </li>
            <li>
              Typing, focus, hover and disabled controls make no sound, and a
              tab in the background stays quiet.
            </li>
          </ul>
        </Prose>
      </Section>
    </Page>
  )
}
