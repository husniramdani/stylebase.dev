import * as React from "react"

import { cn } from "@/lib/utils"

// The component style shown across the docs: Clean (default) or Classic.
// Stored in localStorage so the sidebar menu, the preview toolbar and every page agree.

export type Look = "clean" | "classic"

const KEY = "stylebase-style"
const EVENT = "stylebase-style"

function read(): Look {
  return localStorage.getItem(KEY) === "classic" ? "classic" : "clean"
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(EVENT, onChange)
    window.removeEventListener("storage", onChange)
  }
}

export function setLook(look: Look) {
  localStorage.setItem(KEY, look)
  window.dispatchEvent(new Event(EVENT))
}

export function useLook() {
  return React.useSyncExternalStore(subscribe, read, () => "clean" as Look)
}

export const looks = [
  { value: "classic", label: "Classic" },
  { value: "clean", label: "Clean" },
] as const

export function LookIcon({ look, size = 14 }: { look: Look; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      {look === "classic" ? (
        <path
          fill="currentColor"
          d="M12.0421 2.25C14.1223 2.24999 15.7598 2.25 17.0382 2.42188C18.3466 2.59783 19.3905 2.9666 20.212 3.78809C21.0335 4.60957 21.4023 5.65356 21.5782 6.96191C21.7501 8.24033 21.7501 9.87786 21.7501 11.958V12.042C21.7501 14.1221 21.7501 15.7597 21.5782 17.0381C21.4023 18.3464 21.0335 19.3904 20.212 20.2119C19.3905 21.0334 18.3466 21.4022 17.0382 21.5781C15.7598 21.75 14.1223 21.75 12.0421 21.75H11.9581C9.87798 21.75 8.24045 21.75 6.96204 21.5781C5.65368 21.4022 4.60969 21.0334 3.78821 20.2119C2.96672 19.3904 2.59796 18.3464 2.422 17.0381C2.25012 15.7597 2.25011 14.1221 2.25012 12.042V11.958C2.25011 9.87786 2.25012 8.24033 2.422 6.96191C2.59796 5.65356 2.96672 4.60957 3.78821 3.78809C4.60969 2.9666 5.65368 2.59783 6.96204 2.42188C8.24045 2.25 9.87798 2.24999 11.9581 2.25H12.0421ZM12.0001 7C11.3166 7 10.7435 6.99895 10.2765 7.03711C9.79784 7.07623 9.34306 7.16182 8.91125 7.38184C8.25274 7.71738 7.71751 8.25262 7.38196 8.91113C7.16194 9.34293 7.07635 9.79771 7.03723 10.2764C6.99907 10.7434 7.00012 11.3164 7.00012 12C7.00012 12.6836 6.99907 13.2566 7.03723 13.7236C7.07635 14.2023 7.16194 14.6571 7.38196 15.0889C7.7175 15.7474 8.25274 16.2826 8.91125 16.6182C9.34306 16.8382 9.79784 16.9238 10.2765 16.9629C10.7435 17.001 11.3166 17 12.0001 17C12.6837 17 13.2567 17.001 13.7238 16.9629C14.2024 16.9238 14.6572 16.8382 15.089 16.6182C15.7475 16.2826 16.2827 15.7474 16.6183 15.0889C16.8383 14.6571 16.9239 14.2023 16.963 13.7236C17.0012 13.2566 17.0001 12.6836 17.0001 12C17.0001 11.3164 17.0012 10.7434 16.963 10.2764C16.9239 9.79771 16.8383 9.34293 16.6183 8.91113C16.2827 8.25262 15.7475 7.71738 15.089 7.38184C14.6572 7.16182 14.2024 7.07623 13.7238 7.03711C13.2567 6.99895 12.6837 7 12.0001 7ZM12.0001 9C12.7167 9 13.194 9.00032 13.5607 9.03027C13.9152 9.05924 14.0778 9.11072 14.1808 9.16309C14.463 9.3069 14.6932 9.5371 14.837 9.81934C14.8894 9.92228 14.9409 10.0849 14.9698 10.4395C14.9998 10.8062 15.0001 11.2835 15.0001 12C15.0001 12.7165 14.9998 13.1938 14.9698 13.5605C14.9409 13.9151 14.8894 14.0777 14.837 14.1807C14.6932 14.4629 14.463 14.6931 14.1808 14.8369C14.0778 14.8893 13.9152 14.9408 13.5607 14.9697C13.194 14.9997 12.7167 15 12.0001 15C11.2836 15 10.8063 14.9997 10.4396 14.9697C10.085 14.9408 9.9224 14.8893 9.81946 14.8369C9.53722 14.6931 9.30702 14.4629 9.16321 14.1807C9.11084 14.0777 9.05936 13.9151 9.0304 13.5605C9.00044 13.1938 9.00012 12.7165 9.00012 12C9.00012 11.2835 9.00044 10.8062 9.0304 10.4395C9.05936 10.0849 9.11084 9.92228 9.16321 9.81934C9.30702 9.53709 9.53722 9.3069 9.81946 9.16309C9.9224 9.11072 10.085 9.05924 10.4396 9.03027C10.8063 9.00032 11.2836 9 12.0001 9Z"
        />
      ) : (
        <path
          fill="currentColor"
          fillRule="evenodd"
          clipRule="evenodd"
          d="M11.9428 1.75H12.0572C14.2479 1.74999 15.9686 1.74998 17.312 1.93059C18.6886 2.11568 19.7809 2.50271 20.6391 3.36091C21.4973 4.21911 21.8843 5.31137 22.0694 6.68802C22.25 8.03144 22.25 9.75212 22.25 11.9428V12.0572C22.25 14.2479 22.25 15.9686 22.0694 17.312C21.8843 18.6886 21.4973 19.7809 20.6391 20.6391C19.7809 21.4973 18.6886 21.8843 17.312 22.0694C15.9686 22.25 14.2479 22.25 12.0572 22.25H11.9428C9.75212 22.25 8.03144 22.25 6.68802 22.0694C5.31137 21.8843 4.21911 21.4973 3.36091 20.6391C2.50271 19.7809 2.11568 18.6886 1.93059 17.312C1.74998 15.9686 1.74999 14.2479 1.75 12.0572V11.9428C1.74999 9.75212 1.74998 8.03144 1.93059 6.68802C2.11568 5.31137 2.50272 4.21911 3.36091 3.36091C4.21911 2.50271 5.31137 2.11568 6.68802 1.93059C8.03144 1.74998 9.75212 1.74999 11.9428 1.75Z"
        />
      )}
    </svg>
  )
}

// Sidebar picker: "Style · Clean ⇕" with a two-option listbox.
export function StyleMenu() {
  const look = useLook()
  const [open, setOpen] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)
  const id = React.useId()

  React.useEffect(() => {
    if (!open) return
    const close = (event: Event) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !ref.current?.contains(event.target as Node)
      )
        setOpen(false)
    }
    document.addEventListener("pointerdown", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("pointerdown", close)
      document.removeEventListener("keydown", close)
    }
  }, [open])

  return (
    <div ref={ref} className="style-menu" data-open={open || undefined}>
      <button
        type="button"
        className="style-menu__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C12.8417 22 14 22.1163 14 21C14 20.391 13.6832 19.9212 13.3686 19.4544C12.9082 18.7715 12.4523 18.0953 13 17C13.6667 15.6667 14.7778 15.6667 16.4815 15.6667C17.3334 15.6667 18.3334 15.6667 19.5 15.5C21.601 15.1999 22 13.9084 22 12Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="9.5" cy="8.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="16.5" cy="9.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M7.125 15H7M7.25 15C7.25 15.1381 7.13807 15.25 7 15.25C6.86193 15.25 6.75 15.1381 6.75 15C6.75 14.8619 6.86193 14.75 7 14.75C7.13807 14.75 7.25 14.8619 7.25 15Z"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
        </svg>
        <span>Style</span>
        <span className="style-menu__value" data-look={look}>
          {look === "clean" ? "Clean" : "Classic"}
        </span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M18 14C18 14 13.5811 19 12 19C10.4188 19 6 14 6 14"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
          <path
            d="M18 9.99996C18 9.99996 13.5811 5.00001 12 5C10.4188 4.99999 6 10 6 10"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
        </svg>
      </button>
      {open && (
        <div
          id={id}
          role="listbox"
          aria-label="Component style"
          className="style-menu__pop"
        >
          {looks.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={look === option.value}
              data-look={option.value}
              className="style-menu__option"
              onClick={() => {
                setLook(option.value)
                setOpen(false)
              }}
            >
              <span className="style-menu__preview">
                <LookIcon look={option.value} size={16} />
              </span>
              <span className="style-menu__name">{option.label}</span>
              {look === option.value && (
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
                  <path
                    fill="currentColor"
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M19.6905 5.77665C20.09 6.15799 20.1047 6.79098 19.7234 7.19048L9.22336 18.1905C9.03745 18.3852 8.78086 18.4968 8.51163 18.4999C8.2424 18.5031 7.98328 18.3975 7.79289 18.2071L4.29289 14.7071C3.90237 14.3166 3.90237 13.6834 4.29289 13.2929C4.68342 12.9024 5.31658 12.9024 5.70711 13.2929L8.48336 16.0692L18.2766 5.80953C18.658 5.41003 19.291 5.39531 19.6905 5.77665Z"
                  />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Preview toolbar radios: Classic / Clean.
export function StyleRadios() {
  const look = useLook()
  return (
    <div className="stage-radios" role="radiogroup" aria-label="Component style">
      {looks.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          data-look={option.value}
          aria-checked={look === option.value}
          aria-label={`${option.label} style`}
          data-tip={`${option.label} style`}
          className={cn("stage-btn")}
          onClick={() => setLook(option.value)}
        >
          <LookIcon look={option.value} />
        </button>
      ))}
    </div>
  )
}
