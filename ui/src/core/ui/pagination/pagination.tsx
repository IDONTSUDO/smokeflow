import "./pagination.css";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  busy?: boolean;
};

function pageNumbers(current: number, total: number) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, total];
  if (current >= total - 3) return [1, total - 4, total - 3, total - 2, total - 1, total];
  return [1, current - 1, current, current + 1, total];
}

const integer = new Intl.NumberFormat("ru-RU");

export const Pagination = ({
  currentPage, totalPages, totalCount, onPageChange, busy,
}: PaginationProps) => {
  const pages = pageNumbers(currentPage, totalPages);
  const lastDigit = totalCount % 10;
  const lastTwoDigits = totalCount % 100;
  const countLabel = lastDigit === 1 && lastTwoDigits !== 11 ? "запись"
    : lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14) ? "записи" : "записей";

  return (
    <footer className="table-pagination">
      <span className="table-pagination__count">{integer.format(totalCount)} {countLabel}</span>
      {totalPages > 0 && (
        <nav className="table-pagination__controls" aria-label="Страницы таблицы" aria-busy={busy}>
          <button type="button" className="table-pagination__button" disabled={busy || currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)} aria-label="Предыдущая страница">
            <Chevron />
          </button>
          {pages.map((page, index) => (
            <span className="table-pagination__item" key={page}>
              {index > 0 && page - pages[index - 1] > 1 && <span aria-hidden="true">…</span>}
              <button type="button" className="table-pagination__button" aria-label={`Страница ${page}`}
                aria-current={page === currentPage ? "page" : undefined} disabled={busy}
                onClick={() => { if (page !== currentPage) onPageChange(page); }}>
                {page}
              </button>
            </span>
          ))}
          <button type="button" className="table-pagination__button" disabled={busy || currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)} aria-label="Следующая страница">
            <Chevron next />
          </button>
        </nav>
      )}
    </footer>
  );
};

const Chevron = ({ next = false }: { next?: boolean }) => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d={next ? "m6 4 4 4-4 4" : "m10 4-4 4 4 4"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
