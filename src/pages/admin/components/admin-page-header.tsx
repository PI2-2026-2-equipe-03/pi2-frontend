import type { Ref } from 'react'

type AdminPageHeaderProps = {
  title: string
  description: string
  // lets the page send focus here when the element that had it is gone
  titleRef?: Ref<HTMLHeadingElement>
}

export function AdminPageHeader({
  title,
  description,
  titleRef,
}: AdminPageHeaderProps) {
  return (
    <header>
      <h1
        ref={titleRef}
        tabIndex={-1}
        className="text-tg-brand-text text-2xl font-bold outline-none md:text-3xl"
      >
        {title}
      </h1>
      <p className="text-tg-brand-text font-medium">{description}</p>
    </header>
  )
}
