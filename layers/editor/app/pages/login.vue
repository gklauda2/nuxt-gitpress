<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const route = useRoute()
const { t } = useI18n()
const { configured, signedIn } = useEditorSession()
const signInMethod = useState<'web' | 'device'>('editor-sign-in', () => 'web')
// Built without a repository: there is nothing a sign-in could be checked against.
const incomplete = useState('editor-incomplete', () => false)

// Only targets within the editor, so that the address cannot lead elsewhere.
const nextPath = computed(() => {
  const wanted = String(route.query.next ?? '')
  return isInternalPath(wanted) && !wanted.startsWith('/login') ? wanted : '/'
})

if (!configured.value || signedIn.value) await navigateTo(nextPath.value, { replace: true })

const problems = computed<Record<string, string>>(() => ({
  account: t('editor.login.errors.account'),
  permission: t('editor.login.errors.permission'),
  setup: t('editor.login.errors.setup'),
  login: t('editor.login.errors.login')
}))
const problem = computed(() => incomplete.value ? t('editor.login.errors.repository') : problems.value[String(route.query.error ?? '')])

// The target travels as a cookie over the detour to GitHub and back.
const next = useCookie('editor-next', { path: '/', maxAge: 600, sameSite: 'lax' })
const pending = ref(false)

async function signIn() {
  pending.value = true
  next.value = nextPath.value
  // Not a page of the app: the address needs the path the administration lives under.
  await navigateTo(`${useRuntimeConfig().app.baseURL.replace(/\/+$/, '')}/auth/github`, { external: true })
}

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.login.title') }), robots: 'noindex' })
</script>

<template>
  <div class="mx-auto max-w-md p-4 pt-16">
    <h1 class="mb-1 text-xl font-semibold">
      {{ t('editor.login.title') }}
    </h1>
    <!-- Seen by everyone who finds this address: it does not say which repository. -->
    <p class="mb-5 text-muted">
      {{ t('editor.login.intro') }}
    </p>

    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :description="problem"
      class="mb-4"
    />

    <DeviceSignIn
      v-if="signInMethod === 'device' && !incomplete"
      :next="nextPath"
    />
    <UButton
      v-else-if="!incomplete"
      icon="i-simple-icons-github"
      color="neutral"
      size="lg"
      block
      :loading="pending"
      @click="signIn"
    >
      {{ t('editor.login.signIn') }}
    </UButton>

    <p class="mt-4 text-muted">
      {{ t('editor.login.note') }}
    </p>
  </div>
</template>
