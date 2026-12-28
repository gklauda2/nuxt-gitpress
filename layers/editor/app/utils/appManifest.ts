/** Where someone is while the administration of a new blog is set up. */
export type SetupStep = 'app' | 'switch' | 'code' | 'access'

/** The longest name GitHub takes for an App. */
const NAME_LENGTH = 34

/**
 * What GitHub needs to know to make the App of a blog: its form is filled in
 * with it. `origin` is the address of the blog, `base` the path of the
 * administration (`/admin/`). `suffix` keeps the name apart from those of all
 * other Apps at GitHub, where a name exists only once.
 */
export function appManifest(origin: string, base: string, suffix: string) {
  const host = new URL(origin).hostname.replace(/^www\./, '')
  const end = ` editor ${suffix}`
  const admin = `${origin}${base.replace(/\/*$/, '/')}`
  return {
    name: `${host.split('.')[0]!.slice(0, NAME_LENGTH - end.length).replace(/-+$/, '')}${end}`,
    url: origin,
    // GitHub reports nothing to the blog.
    hook_attributes: { url: origin, active: false },
    redirect_url: `${admin}api/sign-in/app-created`,
    // Back to the administration once the repository was chosen.
    setup_url: `${admin}login`,
    public: false,
    default_permissions: { contents: 'write' },
    default_events: []
  }
}
