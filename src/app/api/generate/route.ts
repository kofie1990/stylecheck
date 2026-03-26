import { NextRequest, NextResponse } from "next/server";

function buildInstruction(targetHairstyle: string, hairColor: string): string {
  // Since we are now passing a reference image to the AI, the prompt should 
  // explicitly tell the model to use the reference image for the style transfer.
  const formattedStyle = targetHairstyle ? targetHairstyle.replace(/_/g, " ") : "new hairstyle";
  let instruction = `Change the person's hairstyle to match the ${formattedStyle} shown in the reference image perfectly.`;

  if (hairColor && hairColor !== "natural") {
    instruction += ` Ensure the hair color is ${hairColor.replace(/_/g, " ")}.`;
  }

  instruction += ` Preserve the subject's original face, identity, lighting, and background exactly.`;

  return instruction;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { image_url, reference_image_url, target_hairstyle, hair_color } = body;

    if (!image_url) {
      return NextResponse.json({ error: "image_url is required" }, { status: 400 });
    }

    if (!process.env.REPLICATE_API_TOKEN) {
      return NextResponse.json({ error: "REPLICATE_API_TOKEN is not configured" }, { status: 500 });
    }

    const instruction = buildInstruction(target_hairstyle || "long_hair", hair_color || "natural");

    const inputImages = reference_image_url ? [image_url, reference_image_url] : [image_url];

    const response = await fetch(
      "https://api.replicate.com/v1/models/black-forest-labs/flux-2-pro/predictions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.REPLICATE_API_TOKEN}`,
          "Content-Type": "application/json",
          "Prefer": "wait"
        },
        body: JSON.stringify({
          input: {
            prompt: instruction,
            input_images: inputImages,
            aspect_ratio: "match_input_image",
            output_format: "png"
          }
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Replicate API error:", response.status, errorText);
      throw new Error(`Replicate API error: ${response.status} - ${errorText}`);
    }

    let data = await response.json();

    // Replicate uses an async polling system
    let attempts = 0;
    while (
      data.status !== "succeeded" &&
      data.status !== "failed" &&
      data.status !== "canceled" &&
      attempts < 60
    ) {
      await new Promise((r) => setTimeout(r, 2000));
      const res = await fetch(data.urls.get, {
        headers: {
          Authorization: `Bearer ${process.env.REPLICATE_API_TOKEN}`,
        },
      });
      data = await res.json();
      attempts++;
    }

    if (data.status !== "succeeded") {
      throw new Error(data.error || "Image generation failed.");
    }

    let resultImageUrl = null;
    if (Array.isArray(data.output) && data.output.length > 0) {
      resultImageUrl = data.output[0];
    } else if (typeof data.output === "string") {
      resultImageUrl = data.output;
    }

    if (!resultImageUrl) {
      throw new Error("No image generated or unexpected response structure from Wavespeed API.");
    }

    return NextResponse.json({
      image_url: resultImageUrl,
    });
  } catch (error: unknown) {
    console.error("Generation error:", error);
    const message = error instanceof Error ? error.message : "Failed to generate hairstyle";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
