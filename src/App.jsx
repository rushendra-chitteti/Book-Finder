import React, { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

export default function App() {
  const [query, setQuery] = useState("");
  const [author, setAuthor] = useState("");
  const [yearFrom, setYearFrom] = useState("");
  const [yearTo, setYearTo] = useState("");
  const [lang, setLang] = useState("");
  const [sort, setSort] = useState("relevance");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(12);
  const [data, setData] = useState({ docs: [], numFound: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const controllerRef = useRef(null);

  const totalPages = useMemo(() => {
    if (!data?.numFound) return 0;
    const cap = Math.min(1000, data.numFound);
    return Math.max(1, Math.ceil(cap / perPage));
  }, [data, perPage]);

  const url = useMemo(() => {
    const u = new URL("https://openlibrary.org/search.json");
    if (query.trim()) u.searchParams.set("title", query.trim());
    if (author.trim()) u.searchParams.set("author", author.trim());
    u.searchParams.set("page", String(page));
    u.searchParams.set("limit", String(perPage));
    if (yearFrom) u.searchParams.set("first_publish_year>=", yearFrom);
    if (yearTo) u.searchParams.set("first_publish_year<=", yearTo);
    if (lang) u.searchParams.set("language", lang);
    if (sort === "newest") u.searchParams.set("sort", "new");
    else if (sort === "oldest") u.searchParams.set("sort", "old");
    return u.toString();
  }, [query, author, page, perPage, yearFrom, yearTo, lang, sort]);

  useEffect(() => {
    setError("");
    if (!query && !author) {
      setData({ docs: [], numFound: 0 });
      return;
    }
    const doFetch = () => {
      setLoading(true);
      controllerRef.current?.abort();
      const ctl = new AbortController();
      controllerRef.current = ctl;
      fetch(url, { signal: ctl.signal })
        .then(async (r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          const json = await r.json();
          setData(json);
        })
        .catch((e) => {
          if (e.name === "AbortError") return;
          setError(e.message || "Something went wrong");
        })
        .finally(() => setLoading(false));
    };
    const t = setTimeout(doFetch, 400);
    return () => clearTimeout(t);
  }, [url]);

  const onSubmit = (e) => {
    e.preventDefault();
    setPage(1);
  };

  const results = data?.docs ?? [];

  function coverUrl(doc) {
    if (doc.cover_i)
      return `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`;
    if (doc.isbn?.length)
      return `https://covers.openlibrary.org/b/isbn/${doc.isbn[0]}-M.jpg`;
    return null;
  }

  function resetFilters() {
    setAuthor("");
    setYearFrom("");
    setYearTo("");
    setLang("");
    setSort("relevance");
    setPerPage(12);
    setPage(1);
  }

  return (
    <div className="app-container">
      <header className="header">
        <h1>📚 Book Finder</h1>
        <p>Search Open Library by title, author & filters</p>

        <form onSubmit={onSubmit} className="search-bar">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title (e.g., Harry Potter)"
          />
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Author (optional)"
          />
          <button type="submit">Search</button>
        </form>

        <div className="filters">
          <input
            value={yearFrom}
            onChange={(e) => setYearFrom(e.target.value)}
            placeholder="From (Year)"
          />
          <input
            value={yearTo}
            onChange={(e) => setYearTo(e.target.value)}
            placeholder="To (Year)"
          />
          <input
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            placeholder="Language (eng, fre, spa)"
          />
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="relevance">Relevance</option>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
          <select
            value={perPage}
            onChange={(e) => setPerPage(Number(e.target.value))}
          >
            <option value={12}>12</option>
            <option value={24}>24</option>
            <option value={36}>36</option>
          </select>
          <button onClick={resetFilters}>Reset</button>
        </div>
      </header>

      <main>
        <div className="status-bar">
          {loading
            ? "Searching…"
            : error
            ? error
            : results.length > 0
            ? `${data.numFound} results`
            : "No results yet"}
        </div>

        {results.length === 0 && !loading ? (
          <p className="empty-state">
            {query || author
              ? "No results found. Try adjusting your filters."
              : "Start by searching for a book title or author."}
          </p>
        ) : (
          <div className="results-grid">
            {results.map((doc) => (
              <div key={doc.key} className="book-card">
                {coverUrl(doc) ? (
                  <img src={coverUrl(doc)} alt={doc.title} />
                ) : (
                  <div className="no-cover">No cover</div>
                )}
                <h3>{doc.title}</h3>
                <p>{(doc.author_name || []).slice(0, 2).join(", ")}</p>
              </div>
            ))}
          </div>
        )}

        {results.length > 0 && (
          <div className="pagination">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Prev
            </button>
            <span>
              Page {page} of {totalPages || 1}
            </span>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= totalPages}
            >
              Next
            </button>
          </div>
        )}
      </main>

      <footer>
        <p>Built using the Open Library API.</p>
      </footer>
    </div>
  );
}
