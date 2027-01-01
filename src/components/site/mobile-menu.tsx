'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Menu do celular. O cabeçalho não é remontado quando a pessoa navega, então
 * o <details> precisa ser fechado aqui: ao tocar num link (inclusive o da
 * página atual) e quando o endereço muda (botão voltar).
 */
export function MobileMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [pathname, search]);

  return (
    <details
      ref={ref}
      className="group lg:hidden"
      onClick={(event) => {
        if ((event.target as Element).closest('a') && ref.current) ref.current.open = false;
      }}
    >
      {children}
    </details>
  );
}
