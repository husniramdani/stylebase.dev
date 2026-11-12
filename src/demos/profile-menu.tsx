import type { ComponentType } from "react"

import { ProfileMenu as Clean } from "../../registry/stylebase/ui/profile-menu"
import { ProfileMenu as Classic } from "../../registry/stylebase/ui/profile-menu-classic"

const css = `
.profile-demo { display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; width: 100%; }
.doc-card__preview .profile-demo { position: absolute; inset: 0; }
.doc-card__preview .profile-demo .ui-pm { zoom: 0.58; }
.stage .profile-demo .ui-pmc { zoom: 1.15; }
.doc-card__preview .profile-demo .ui-pmc { zoom: 0.62; }
`

function demo(ProfileMenu: typeof Clean): ComponentType {
  return function ProfileMenuDemo() {
    return (
      <div className="profile-demo">
        <style href="demo-profile-menu" precedence="default">
          {css}
        </style>
        <ProfileMenu
          name="Lena Hartmann"
          email="lena.hartmann@fastmail.com"
          setup={{ done: 3, total: 5, next: "Add a profile photo" }}
        />
      </div>
    )
  }
}

export default { clean: demo(Clean), classic: demo(Classic) }
