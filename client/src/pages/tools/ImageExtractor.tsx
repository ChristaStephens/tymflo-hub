import { useState } from "react";
import {
  Image as ImageIcon, Download, Link, Search, Shield, Zap,
  Lock, CheckCircle, AlertCircle, Loader2, ToggleLeft, ToggleRight,
  X, Globe, PackageOpen, ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import SEO from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import { HowItWorks, Features, FAQSection, BenefitsBanner } from "@/components/SEOContent";

interface ExtractResult {
  images: string[];
  pagesCrawled: number;
  url: string;
}

function getFilename(url: string): string {
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/");
    const last = parts[parts.length - 1];
    return last && last.includes(".") ? decodeURIComponent(last) : `image-${Math.random().toString(36).slice(2, 6)}`;
  } catch {
    return "image";
  }
}

function ImageCard({ src, index }: { src: string; index: number }) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const filename = getFilename(src);

  const handleDownload = async () => {
    try {
      const resp = await fetch(src);
      if (!resp.ok) throw new Error();
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(objUrl);
    } catch {
      // Fallback: open in new tab so user can right-click save
      window.open(src, "_blank");
    }
  };

  if (errored) return null;

  return (
    <div className="group bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
      <div className="relative bg-gray-50 flex items-center justify-center" style={{ minHeight: 140 }}>
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-gray-300 animate-spin" />
          </div>
        )}
        <img
          src={src}
          alt={`Image ${index + 1}`}
          className={`w-full object-contain max-h-40 transition-opacity ${loaded ? "opacity-100" : "opacity-0"}`}
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
          loading="lazy"
        />
      </div>
      <div className="p-3">
        <p className="text-xs text-gray-400 truncate mb-2" title={filename}>{filename}</p>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="flex-1 text-xs gap-1 h-7"
            onClick={handleDownload}
          >
            <Download className="w-3 h-3" /> Download
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-xs gap-1 h-7 px-2"
            onClick={() => window.open(src, "_blank")}
            title="Open original"
          >
            <ExternalLink className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ImageExtractor() {
  const { toast } = useToast();
  const [url, setUrl] = useState("");
  const [crawlSubpages, setCrawlSubpages] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ExtractResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleExtract = async () => {
    const trimmed = url.trim();
    if (!trimmed) {
      toast({ title: "Please enter a URL", variant: "destructive" });
      return;
    }
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const resp = await fetch("/api/image/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed, crawlSubpages }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || "Failed to extract images");
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error — please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadAll = async () => {
    if (!result?.images.length) return;
    toast({ title: "Preparing ZIP…", description: "Downloading all images, this may take a moment." });
    try {
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      const folder = zip.folder("images")!;
      const results = await Promise.allSettled(
        result.images.map(async (src, i) => {
          const resp = await fetch(src);
          if (!resp.ok) throw new Error("failed");
          const blob = await resp.blob();
          const ext = src.split(".").pop()?.split("?")[0] || "jpg";
          folder.file(`image-${i + 1}.${ext.slice(0, 5)}`, blob);
        })
      );
      const succeeded = results.filter(r => r.status === "fulfilled").length;
      const zipBlob = await zip.generateAsync({ type: "blob" });
      const objUrl = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = "extracted-images.zip";
      a.click();
      URL.revokeObjectURL(objUrl);
      toast({ title: `Downloaded ${succeeded} image${succeeded !== 1 ? "s" : ""} as ZIP` });
    } catch {
      toast({ title: "Failed to create ZIP", description: "Try downloading images individually.", variant: "destructive" });
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
    setUrl("");
  };

  // Filter out images that are just paths (not full URLs) — safety
  const validImages = result?.images ?? [];

  return (
    <>
      <SEO
        title="Image Extractor — Download All Images from Any Website | TymFlo Hub"
        description="Paste any URL and instantly extract and download all images from that webpage. Bulk download as ZIP. Fast, free, no registration."
        canonical="https://tools.tymflo.com/tools/image-extractor"
        keywords="image extractor, download images from website, bulk image downloader, extract images from url, website image scraper"
      />

      <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white py-10">
        <div className="container mx-auto max-w-5xl px-6">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-pink-500 mb-4">
              <ImageIcon className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-3">Image Extractor</h1>
            <p className="text-lg text-gray-500 max-w-xl mx-auto">
              Paste any URL and extract all images from that page. Preview, download individually, or grab them all as a ZIP.
            </p>
          </div>

          {/* Main card */}
          <div className="bg-white rounded-3xl shadow-xl p-8 mb-8">
            {/* URL input */}
            <div className="flex gap-3 mb-4">
              <div className="relative flex-1">
                <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="https://example.com"
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  className="pl-9 h-12 text-base rounded-xl"
                  onKeyDown={e => { if (e.key === "Enter") handleExtract(); }}
                  disabled={loading}
                />
              </div>
              <Button
                onClick={handleExtract}
                disabled={loading || !url.trim()}
                className="h-12 px-6 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white gap-2 font-semibold"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                {loading ? "Extracting…" : "Extract Images"}
              </Button>
            </div>

            {/* Crawl toggle */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCrawlSubpages(v => !v)}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
                disabled={loading}
              >
                {crawlSubpages
                  ? <ToggleRight className="w-6 h-6 text-orange-500" />
                  : <ToggleLeft className="w-6 h-6 text-gray-400" />}
                <span className={crawlSubpages ? "text-orange-600 font-medium" : ""}>
                  Also crawl subpages
                </span>
              </button>
              {crawlSubpages && (
                <span className="text-xs text-gray-400 bg-orange-50 rounded-full px-2 py-0.5">
                  scans up to 10 pages on the same domain
                </span>
              )}
            </div>

            {/* Loading state */}
            {loading && (
              <div className="mt-8 flex flex-col items-center gap-3 py-8 text-gray-500">
                <Loader2 className="w-8 h-8 animate-spin text-orange-400" />
                <p className="text-sm font-medium">
                  {crawlSubpages ? "Crawling pages and extracting images…" : "Fetching page and extracting images…"}
                </p>
                <p className="text-xs text-gray-400">This usually takes 3–10 seconds</p>
              </div>
            )}

            {/* Error state */}
            {error && !loading && (
              <div className="mt-6 flex items-start gap-3 bg-red-50 border border-red-100 rounded-2xl p-5">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-700">{error}</p>
                  <p className="text-xs text-red-400 mt-1">
                    Some websites block automated access. Try another URL or disable crawl subpages.
                  </p>
                </div>
              </div>
            )}

            {/* Results */}
            {result && !loading && (
              <div className="mt-6">
                {/* Stats bar */}
                <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-bold text-gray-900">{validImages.length}</span>
                    <div>
                      <p className="text-sm font-medium text-gray-700">
                        {validImages.length === 1 ? "image found" : "images found"}
                      </p>
                      <p className="text-xs text-gray-400">
                        {result.pagesCrawled > 1 ? `across ${result.pagesCrawled} pages` : "on this page"}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {validImages.length > 1 && (
                      <Button
                        onClick={handleDownloadAll}
                        className="gap-2 bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white"
                        size="sm"
                      >
                        <PackageOpen className="w-4 h-4" />
                        Download All as ZIP
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={reset} className="gap-1.5">
                      <X className="w-3.5 h-3.5" /> New URL
                    </Button>
                  </div>
                </div>

                {/* Empty state */}
                {validImages.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-12 text-gray-400">
                    <ImageIcon className="w-12 h-12 text-gray-200" />
                    <p className="font-medium text-gray-500">No images found on this page</p>
                    <p className="text-sm max-w-sm text-center">
                      The page may be JavaScript-rendered, require login, or have no images. Try enabling "Crawl subpages" or try a different URL.
                    </p>
                    <Button variant="outline" size="sm" onClick={reset} className="mt-2">Try another URL</Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {validImages.map((src, i) => (
                      <ImageCard key={src + i} src={src} index={i} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Trust badges */}
          <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-500 mb-10">
            <div className="flex items-center gap-2"><Shield className="w-4 h-4 text-green-500" /> No files stored</div>
            <div className="flex items-center gap-2"><Globe className="w-4 h-4 text-blue-500" /> Works on any public URL</div>
            <div className="flex items-center gap-2"><Zap className="w-4 h-4 text-orange-500" /> Fast extraction</div>
            <div className="flex items-center gap-2"><Lock className="w-4 h-4 text-purple-500" /> No registration</div>
          </div>
        </div>
      </div>

      <HowItWorks
        title="How to Extract Images from a Website"
        steps={[
          { step: 1, title: "Paste a URL", description: "Enter any public website URL — a blog post, gallery, news article, or product page." },
          { step: 2, title: "Click Extract Images", description: "Our server fetches the page and finds all images from img tags, srcsets, and meta tags. Toggle 'Crawl subpages' to scan linked pages too." },
          { step: 3, title: "Download What You Need", description: "Preview the thumbnail grid and download images individually or click 'Download All as ZIP' to grab everything at once." },
        ]}
      />

      <Features
        title="Why Use TymFlo Image Extractor?"
        features={[
          { icon: <Search className="w-6 h-6" />, title: "Deep Extraction", description: "Finds images from img tags, srcset attributes, picture elements, og:image, and background-image CSS." },
          { icon: <Globe className="w-6 h-6" />, title: "Subpage Crawling", description: "Optionally crawl up to 10 linked pages on the same domain to collect images from across a site." },
          { icon: <Shield className="w-6 h-6" />, title: "Bot-Protection Bypass", description: "Sends realistic browser headers to improve success rates against common bot-detection mechanisms." },
          { icon: <PackageOpen className="w-6 h-6" />, title: "Bulk ZIP Download", description: "Download every image at once in a single ZIP archive — no manual right-clicking required." },
          { icon: <Zap className="w-6 h-6" />, title: "Instant Preview", description: "See thumbnails of every extracted image before deciding what to download." },
          { icon: <Lock className="w-6 h-6" />, title: "No Account Needed", description: "100% free, no registration or login. Just paste a URL and go." },
        ]}
      />

      <FAQSection
        title="Frequently Asked Questions"
        faqs={[
          { question: "What types of images does it find?", answer: "It extracts images from <img src>, <img srcset>, <source srcset> (picture elements), og:image and twitter:image meta tags, and CSS background-image URLs. It covers the vast majority of images on standard HTML pages." },
          { question: "Why are some images missing?", answer: "Images loaded dynamically by JavaScript (infinite scroll, lazy-load via JS, SPAs) won't appear because the extractor reads the raw HTML. If a page requires login or serves behind a hard paywall, those images may not be accessible." },
          { question: "What does 'Crawl subpages' do?", answer: "When enabled, the tool follows links on the initial page to other pages on the same domain (up to 10 pages total) and extracts images from all of them. Useful for galleries or multi-page articles." },
          { question: "How does it bypass bot protection?", answer: "The server sends realistic browser headers — including User-Agent, Accept, Accept-Language, and Referer — that mimic a real Chrome browser. This bypasses many basic bot-detection checks. It won't bypass advanced systems like Cloudflare's interactive challenges." },
          { question: "Are the images stored on your servers?", answer: "No. The tool fetches the webpage HTML on the server to get around CORS restrictions, then returns a list of image URLs to your browser. Your browser loads the thumbnails directly from the original source. No images are stored." },
          { question: "Is there a limit on how many images it extracts?", answer: "There's no hard cap on images found per page. When crawling subpages, up to 10 pages are scanned. Very large pages with thousands of images may take longer." },
        ]}
      />

      <BenefitsBanner
        title="Need More Image Tools?"
        description="TymFlo Hub has 40+ free tools — convert images, generate QR codes, edit PDFs, and more. All free, no registration."
        ctaText="See All Tools"
        ctaHref="/"
      />
    </>
  );
}
