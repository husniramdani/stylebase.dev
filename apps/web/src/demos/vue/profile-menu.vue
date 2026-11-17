<script setup lang="ts">
import { ProfileMenu } from "../../../registry/stylebase-vue/ui/profile-menu"
</script>

<template>
  <div class="profile-demo">
    <ProfileMenu
      name="Lena Hartmann"
      email="lena.hartmann@fastmail.com"
      :setup="{ done: 3, total: 5, next: 'Add a profile photo' }"
    />
  </div>
</template>

<style>
.profile-demo { display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; width: 100%; }
.doc-card__preview .profile-demo { position: absolute; inset: 0; }
.doc-card__preview .profile-demo .ui-pm { zoom: 0.58; }
.stage .profile-demo .ui-pmc { zoom: 1.15; }
.doc-card__preview .profile-demo .ui-pmc { zoom: 0.62; }
</style>
