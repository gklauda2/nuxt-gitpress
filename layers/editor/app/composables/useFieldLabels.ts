/** The details of a post or page by the name of their field, as the forms call them. */
export function useFieldLabels() {
  const { t } = useI18n()

  return computed<Record<string, string>>(() => ({
    title: t('editor.post.fields.title'),
    description: t('editor.post.fields.description'),
    date: t('editor.post.fields.date'),
    slug: t('editor.post.fields.slug'),
    addressSlug: t('editor.post.fields.slug'),
    categories: t('editor.post.fields.categories'),
    tags: t('editor.post.fields.tags'),
    image: t('editor.post.fields.image'),
    featuredImage: t('editor.post.fields.featuredImage'),
    isDraft: t('editor.post.fields.draft'),
    featured: t('editor.versions.featured'),
    pinned: t('editor.versions.pinned')
  }))
}
