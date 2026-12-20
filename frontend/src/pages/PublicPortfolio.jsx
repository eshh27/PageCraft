import { useEffect, useRef, useState } from "react";
import PortfolioCanvas from "../components/PortfolioCanvas";
import { fetchPublicPortfolio, recordPortfolioVisit } from "../services/portfolioApi";

function PublicPortfolio() {
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const viewRecordedRef = useRef(false);

  useEffect(() => {
    let isMounted = true;

    const loadPortfolio = async () => {
      const slug = decodeURIComponent(
        window.location.pathname.replace(/^\/p\//, "")
      );

      if (!slug) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const data = await fetchPublicPortfolio(slug);
        if (!isMounted) return;

        setPortfolio(data);

        if (!viewRecordedRef.current && data) {
          viewRecordedRef.current = true;
          const portfolioId = data.id || data._id;
          const portfolioSlug = data.slug || slug;
          recordPortfolioVisit(portfolioSlug || portfolioId);
        }
      } catch (error) {
        console.error("Failed to load public portfolio:", error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadPortfolio();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="public-portfolio">
        <h2>Loading portfolio...</h2>
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="public-portfolio">
        <h2>No published portfolio found.</h2>
      </div>
    );
  }

  return (
    <div className="public-portfolio">
      <PortfolioCanvas
        key={portfolio.id || portfolio._id || portfolio.slug}
        blocks={portfolio.blocks || []}
        addBlock={() => {}}
        moveBlock={() => {}}
        deleteBlock={() => {}}
        selectedBlockId={null}
        setSelectedBlockId={() => {}}
        theme={portfolio.theme || "alabaster"}
        font={portfolio.font || "inter"}
        accentColor={portfolio.accentColor || "#18181b"}
        layout={portfolio.layout || "standard"}
        spacing={portfolio.spacing || "normal"}
        background={portfolio.background || "#ffffff"}
        socialLinks={
          portfolio.socialLinks || {
            github: "",
            linkedin: "",
            website: "",
            email: "",
            phone: "",
          }
        }
        previewMode={true}
        initialContent={portfolio}
      />
    </div>
  );
}

export default PublicPortfolio;
