import { defineArrayMember, defineField, defineType } from "sanity";

// One document holds every photo on the site, in the order they appear.
export const portfolio = defineType({
  name: "portfolio",
  title: "Photos",
  type: "document",
  fields: [
    defineField({
      name: "hero",
      title: "Hero photo",
      type: "image",
      description: "The photo beside the headline (ideally one of you). Set the hotspot to keep the important part in frame when it's cropped.",
      options: { hotspot: true },
    }),
    defineField({
      name: "photos",
      title: "Photos",
      type: "array",
      description: "Open a photo to choose where it appears. Drag photos to change their order.",
      options: { layout: "grid" },
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [
            defineField({
              name: "caption",
              title: "Caption (optional)",
              type: "string",
              description: "Describe the photo for people using a screen reader on the homepage.",
            }),
            defineField({
              name: "showInSelects",
              title: "Show in selects",
              type: "boolean",
              initialValue: false,
              description: "Include this photo in the selects grid and viewer.",
            }),
            defineField({
              name: "showOnHomepage",
              title: "Show on homepage",
              type: "boolean",
              initialValue: false,
              description: "The first six marked photos appear on oscarama.dev in grid order. You can leave “Show in selects” off.",
            }),
          ],
        }),
      ],
    }),
  ],
  preview: { select: { photos: "photos" }, prepare: ({ photos }) => ({ title: "Photos", subtitle: `${photos?.length ?? 0} photos` }) },
});
