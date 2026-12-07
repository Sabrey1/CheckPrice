<template>
  <section class="profile" aria-labelledby="profile-name">
    <header class="identity">
      <i class="avatar pi pi-user" aria-hidden="true"></i>
      <div>
        <span class="name-label">ឈ្មោះ</span>
        <h1 id="profile-name">{{ user.full_name || user.username || '—' }}</h1>
      </div>
    </header>
    <dl class="details">
      <div class="detail">
        <dt><i class="pi pi-building" aria-hidden="true"></i>សាខា</dt>
        <dd>{{ user.brach_name || '—' }}</dd>
      </div>
      <div class="detail">
        <dt><i class="pi pi-envelope" aria-hidden="true"></i>អ៊ីមែល</dt>
        <dd>{{ user.email || '—' }}</dd>
      </div>
    </dl>
  </section>
</template>

<script setup>
import { useAuth } from '@/composable/useAuth'

const { getUser } = useAuth()
const user = getUser() || {}
</script>

<style scoped>
.profile {
  width: min(38rem, calc(100% - 2rem));
  margin: clamp(1rem, 5vw, 4rem) auto;
  overflow: hidden;
  border: 1px solid #d8e5df;
  border-radius: 1.25rem;
  background: #fff;
  color: #17372e;
  box-shadow: 0 12px 36px rgb(26 65 49 / 9%);
}

.identity {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 1.2rem;
  padding: clamp(1.5rem, 5vw, 2.75rem);
  background: repeating-radial-gradient(circle at 110% 120%, transparent 0 21px, rgb(255 255 255 / 6%) 22px 23px),
    linear-gradient(110deg, #123e36, #216955);
  color: white;
}

.avatar {
  display: grid;
  place-items: center;
  width: 3.75rem;
  height: 3.75rem;
  border: 1px solid #acd6c4;
  border-radius: 50%;
  background: #d5f1e3;
  color: #205742;
  font-size: 1.6rem;
}

.name-label { color: #d7eee4; }
h1 { margin: .25rem 0 0; font-size: clamp(1.45rem, 4vw, 2rem); }
h1, dd { line-height: 1.6; overflow-wrap: anywhere; }

.details { margin: 0; padding: .25rem clamp(1.5rem, 5vw, 2.75rem); }
.detail { padding: 1.25rem 0; }
.detail + .detail { border-top: 1px solid #e0eae5; }
dt { display: flex; align-items: center; gap: .75rem; color: #52695e; }
dt i { width: 1rem; color: #33765e; }
dd { margin: .35rem 0 0 1.75rem; font-size: 1.1rem; font-weight: 600; }
</style>
