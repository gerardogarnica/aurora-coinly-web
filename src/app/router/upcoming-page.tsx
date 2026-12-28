import { ProfileLink } from '@/app/layout/profile-link'
import { MessageState } from '@/shared/components/message-state'
import { PageHeader } from '@/shared/components/page-header'

/** Holds the place of a screen until its phase of `tasks/todo.md`. Gone before the release. */
export function UpcomingPage({ title }: { title: string }) {
  return (
    <>
      <PageHeader
        title={title}
        action={
          <div className="lg:hidden">
            <ProfileLink />
          </div>
        }
      />
      <MessageState title="Estamos construyendo esta pantalla" />
    </>
  )
}
