<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const route = useRoute()
const { t } = useI18n()
const { configured, signedIn } = useEditorSession()
const signInMethod = useState<'web' | 'device' | 'setup'>('editor-sign-in', () => 'web')
// Built without a repository: there is nothing a sign-in could be checked against.
const incomplete = useState('editor-incomplete', () => false)

// A new blog whose administration is given its GitHub App here.
const setup = useState<EditorSetup>('editor-setup', () => ({ shared: false }))
const settingUp = computed(() => !incomplete.value && (signInMethod.value === 'setup' || !!setup.value.chosen))
const step = ref<SetupStep>(setup.value.install ? 'access' : 'app')

// Only targets within the editor, so that the address cannot lead elsewhere.
const nextPath = computed(() => {
  const wanted = String(route.query.next ?? '')
  return isInternalPath(wanted) && !wanted.startsWith('/login') ? wanted : '/'
})

if (!configured.value || signedIn.value) await navigateTo(nextPath.value, { replace: true })

// Named, because it is easily another one than the blog belongs to. From the
// address, so only what can be the name of an account.
const account = computed(() => /^[\w-]{1,39}$/.exec(String(route.query.account ?? ''))?.[0])

// The repository everyone can read still; the setup waits until it is private.
const open = computed(() => route.query.error === 'public' ? /^[\w.-]+\/[\w.-]+$/.exec(String(route.query.repository ?? ''))?.[0] : undefined)

const problems = computed<Record<string, string>>(() => ({
  account: t('editor.login.errors.account'),
  permission: account.value ? t('editor.login.errors.permissionOf', { account: account.value }) : t('editor.login.errors.permission'),
  owner: t('editor.login.errors.owner', { account: account.value ?? '?' }),
  setup: t('editor.login.errors.setup'),
  login: t('editor.login.errors.login'),
  app: t('editor.login.errors.app')
}))
const problem = computed(() => incomplete.value ? t('editor.login.errors.repository') : problems.value[String(route.query.error ?? '')])

// The target travels as a cookie over the detour to GitHub and back.
const next = useCookie('editor-next', { path: '/', maxAge: 600, sameSite: 'lax' })
const pending = ref(false)
const authPath = `${useRuntimeConfig().app.baseURL.replace(/\/+$/, '')}/auth/github`
// What GitHub has to know to lead back here.
const callback = computed(() => `${window.location.origin}${authPath}`)

async function signIn() {
  pending.value = true
  next.value = nextPath.value
  // Not a page of the app: the address needs the path the administration lives under.
  await navigateTo(authPath, { external: true })
}

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.login.title') }), robots: 'noindex' })
</script>

<template>
  <div
    class="mx-auto p-4 pt-16"
    :class="settingUp ? 'max-w-2xl' : 'max-w-md'"
  >
    <h1 class="mb-1 text-xl font-semibold">
      {{ settingUp ? t('editor.login.setup.title') : t('editor.login.title') }}
    </h1>
    <!-- Seen by everyone who finds this address: it does not say which repository. -->
    <p class="mb-5 text-muted">
      {{ settingUp ? t('editor.login.setup.intro') : t('editor.login.intro') }}
    </p>

    <SetupSteps
      v-if="settingUp"
      :step="step"
      :own="setup.chosen !== 'shared'"
      class="mb-8"
    />

    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :description="problem"
      class="mb-4"
    />

    <UAlert
      v-if="setup.moved"
      color="warning"
      variant="subtle"
      icon="i-lucide-map-pin"
      :title="t('editor.login.moved.title')"
      :description="t('editor.login.moved.text', { address: callback })"
      :actions="[{ label: t('editor.login.setup.openSwitch'), to: setup.moved, target: '_blank', color: 'neutral', variant: 'outline' }]"
      class="mb-4"
    />

    <SetupChoice
      v-if="signInMethod === 'setup' && !incomplete"
      :shared="setup.shared"
    />
    <DeviceSignIn
      v-else-if="signInMethod === 'device' && !incomplete"
      :next="nextPath"
      :setting-up="settingUp"
      @step="step = $event"
    />
    <SetupPrivate
      v-else-if="setup.install && open && !incomplete"
      :repository="open"
      :pending="pending"
      @again="signIn"
    />
    <SetupInstall
      v-else-if="setup.install && !incomplete"
      :install="setup.install"
      @sign-in="signIn"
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
