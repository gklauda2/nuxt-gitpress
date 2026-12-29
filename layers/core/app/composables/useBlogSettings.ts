/**
 * Site settings from `content/settings.yml` (title, menu, channels, header
 * image). In a blog with several languages, the values are those of the main
 * language; what another language calls differently stands under
 * `translations` and replaces them on its pages.
 */
export async function useBlogSettings() {
  const language = useLanguageCode()
  const { data } = await useAsyncData('blog-settings', () => queryCollection('settings').first())
  return computed(() => {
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
      menu: own?.menu ?? data.value?.menu ?? [],
      channels: data.value?.channels ?? [],
      footer: own?.footer ?? data.value?.footer
    }
  })
}
