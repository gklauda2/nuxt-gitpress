import { hasFeed } from '#build/blog-feed.mjs'

/** Whether a channel leads to a feed of the blog already, in whichever language. */
function isFeedOf(to: string, url: string | undefined): boolean {
  const base = siteBase(url)
  return /^(?:\/[a-z-]+)?\/feed(?:\.xml|\/)?$/i.test(base && to.startsWith(`${base}/`) ? to.slice(base.length) : to)
}

/**
 * Site settings from `content/settings.yml` (title, menu, channels, header
 * image). In a blog with several languages, the values are those of the main
 * language; what another language calls differently stands under
 * `translations` and replaces them on its pages.
 */
export async function useBlogSettings() {
  const language = useLanguageCode()
  const { $i18n } = useNuxtApp()
  const { data } = await useAsyncData('blog-settings', () => queryCollection('settings').first())
  return computed(() => {
    // The entry of a file written by hand may lack its address.
    const channels = (data.value?.channels ?? []).filter(channel => typeof channel.to === 'string' && channel.to.trim())
    // The feed is one more place to follow the blog at: it stands behind the
    // channels wherever a theme shows them.
    const feed = feedPath(languageFolderName(language.value))
    const showFeed = hasFeed && (data.value?.feedIcon ?? true) && !channels.some(channel => isFeedOf(channel.to, data.value?.url))
    // The file may write a code in capitals.
    const own = Object.entries(data.value?.translations ?? {}).find(([code]) => code.toLowerCase() === language.value)?.[1]
    return {
      title: own?.title ?? data.value?.title ?? 'Blog',
      url: data.value?.url,
      tagline: own?.tagline ?? data.value?.tagline,
      headerImage: data.value?.headerImage,
      headerImageWidth: data.value?.headerImageWidth,
      headerImageHeight: data.value?.headerImageHeight,
      icon: data.value?.icon,
      postsPerPage: data.value?.postsPerPage ?? 10,
      pagination: data.value?.pagination === 'more' ? 'more' as const : 'numbers' as const,
      postImageWidth: data.value?.postImageWidth,
      menu: own?.menu ?? data.value?.menu ?? [],
      channels: showFeed ? [...channels, { label: $i18n.t('nav.feed'), icon: 'i-lucide-rss', to: feed }] : channels,
      footer: own?.footer ?? data.value?.footer
    }
  })
}
