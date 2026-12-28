/** Where someone is while the administration of a new blog is set up. */
export type SetupStep = 'app' | 'code' | 'access'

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
    callback_urls: [`${admin}auth/github`],
    // Once the repository was chosen, the sign-in goes on by itself.
    setup_url: `${admin}auth/github`,
    // A private App can be authorized by its owner alone, and whoever was
    // invited to write would be turned away by GitHub. A public one opens
    // nothing: the server lets in who can write to the repository.
    public: true,
    // Workflows: the one that keeps the blog current is put there by the
    // administration, because Vercel does not copy it.
    default_permissions: { contents: 'write', workflows: 'write', statuses: 'read' },
    default_events: []
  }
}
