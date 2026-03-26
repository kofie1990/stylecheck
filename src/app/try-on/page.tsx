import { TryOnInterface } from "@/components/TryOnInterface";

export default function TryOnPage() {
  return (
    <div className="min-h-screen pt-12 px-4 md:px-8 pb-32">
      <div className="max-w-5xl mx-auto">
        <div className="mb-12 text-center md:text-left">
          <h1 className="text-4xl md:text-5xl font-serif tracking-tight text-atelier-fg mb-4">
            The Studio
          </h1>
          <p className="text-atelier-muted text-lg max-w-xl">
            Upload a clear, forward-facing photo to begin your transformation. Our AI will seamlessly adapt master-crafted styles to your unique features.
          </p>
        </div>

        <TryOnInterface />
      </div>
    </div>
  );
}
