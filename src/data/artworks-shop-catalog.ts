/**
 * Shop listings added in bulk (December 2026). Stored compactly — one row per
 * listing plus one record per underlying artwork — and expanded into full
 * Artwork records at load. Prices, sizes, materials and feature bullets are
 * copied from each live listing; see AGENTS.md for the rules they follow.
 */
import type { Artwork } from "./artworks";

/** [title, subject, place, region, medium, collections, series] */
type Work = [string, string, string, string, string, string[], string];
/** [shop id, shop path slug, work key, edition label, edition slug, format, material, from price, opening price, sizes, features] */
type Row = [number, string, string, string, string, number, number, string, string, string[], number];

const FORMATS: string[] = ["Framed paper poster (white or black frame)","Unframed matte poster","Stretched canvas print (unframed)","Framed paper poster (matte black pinewood frame)","Framed paper poster (hand-crafted wooden frame)","Arctic fleece blanket","Framed canvas print (black pinewood frame)","Framed paper poster (white, walnut or black frame)","Ceramic accent mug","Framed canvas print (pinewood frame in a choice of colours)","Fine art print with passepartout mount (frame not included)","Textured matte art print"];

const MATERIALS: string[] = ["200gsm matte paper","180gsm fine art photo paper","Canvas","310gsm fine art or 260gsm semi-gloss paper","Fine art or semi-gloss paper","200gsm semi-gloss paper","100% polyester fleece","Cotton-polyester canvas","Archival paper","Ceramic","Matte paper","175gsm fine art paper","Textured 285gsm watercolour paper"];

const FEATURES: string[][] = [
  ["LexJet Premium 200 gsm paper","Protective acrylic cover","Frames available in black, walnut and white finishes","Hanging kit already fixed","Matte paper finish"],
  ["Material: 180 gsm fine art photo paper","Matte paper finish","Horizontal and vertical options available","Scratch and water resistant"],
  ["Rubber dots for stability when hung","Printed with highest quality Greenguard Gold inks","Sustainable canvas made from FSC certified wood","Non-toxic latex inks used for printing"],
  ["Rubber dots on the bottom for stability","Uses unique coating for high quality images","Made from sustainable materials","Printed with non-toxic latex inks"],
  ["Materials: 100% pinewood frame and shatter-proof plexiglass","Horizontal and vertical options available","Paper thickness: 310 gsm for fine art, 260 gsm for semi-glossy paper","Two paper options - fine art and semi-gloss","Matte black color frame finish and brown paper backing","Pre-installed hanging hardware and rubber bumpers"],
  ["Two paper options: fine art and semi-gloss","Pre-installed hanging hardware with rubber bumpers","Vibrant colors with latest printing techniques","Black pinewood frame with shatter-proof plexiglass"],
  ["Two paper options: fine art and semi-gloss","Pre-installed hanging hardware with rubber bumpers","Vibrant colors with the latest printing techniques","Black pinewood frame with shatter-proof plexiglass"],
  ["Rubber dots for stability","High-quality unique coating","Sustainable production with FSC certified wood","Safe latex inks used"],
  ["Materials: 200 gsm semi-gloss coated paper, clear Perspex insert cover","Horizontal and vertical options available","Hand-crafted wooden frame","Ready for hanging"],
  ["Material: 100% polyester fleece (315gsm)","0.1\" (0.2cm) thick","One-sided print","Seam thread color automatically matched to design"],
  ["Vibrant colors with Mimaki UV Inks","Ready to hang with wire hanging kit included","200 gsm semi-gloss coated paper and clear Perspex insert cover","Hand-crafted wooden frame made in the UK"],
  ["Cotton and polyester canvas composite with a special proprietary coating","Black pinewood frame","Made from sustainably sourced materials","Sawtooth hanging hardware included"],
  ["Bright and intense pigment inks","Pre-installed hanging hardware","Available in black, white, and walnut frames","Protective acrylic cover"],
  ["Rubber dots on bottom for stability","Unique canvas coating for high-quality images","Sustainable canvas and frame materials","Non-toxic latex inks used for printing"],
  ["Rubber dots on bottom for stability","Uses unique coating for high-quality images","Sustainable product made with FSC certified wood","Printed with non-toxic latex inks"],
  ["Pigment inks for bright and intense colors","Pre-installed hanging hardware for easy display","Available in black, white, and walnut MDF frames","Protective acrylic cover for durability"],
  ["Bright and intense pigment inks","Pre-installed hanging hardware","MDF frame available in black, white, and walnut colors","Matte paper finish"],
  ["Two paper options: Fine art and semi-gloss","Pre-installed hanging hardware with rubber bumpers","Vibrant colors with latest printing techniques","100% pinewood frame with shatter-proof plexiglass"],
  ["Two paper options: fine art and semi-gloss","Pre-installed hanging hardware and rubber bumpers","Vibrant colors with the latest printing techniques","Black pinewood frame with shatter-proof plexiglass"],
  ["Vibrant colors from high-quality Mimaki UV Inks for stunning visuals.","Ready to hang upon arrival with included wire hanging kit.","Crafted with 200 gsm semi-gloss coated paper and clear Perspex cover for durability.","Hand-crafted wooden frame made in the UK from globally sourced materials."],
  ["Vibrant colors using advanced printing techniques for stunning visuals","Arrives ready to hang with included back and wire kit","Made from durable 200 gsm semi-gloss coated paper and clear Perspex","Hand-crafted wooden frame for a touch of elegance"],
  ["Vibrant colors with crisp detail from advanced printing techniques.","Ready to hang with an enclosed back and wire hanging kit included.","Crafted from 200 gsm semi-gloss coated paper with a clear Perspex cover.","Hand-crafted wooden frames made in the UK using globally sourced materials."],
  ["Vibrant colors achieved using high-quality Mimaki UV Inks for striking designs.","Ready to hang with an enclosed back and wire hanging kit included.","Crafted from durable 200 gsm semi-gloss coated paper with a clear Perspex insert.","Hand-crafted wooden frame made in the UK using globally sourced materials."],
  ["Vibrant colors achieved through advanced printing techniques using Mimaki UV Inks.","Framed posters arrive ready to hang with a wire kit included.","Crafted with sturdy 200 gsm semi-gloss coated paper and a clear Perspex cover.","Customizable frame options in horizontal, vertical, and square designs."],
  ["Vibrant colors using Mimaki UV Inks for bright, crisp designs","Includes a wire hanging kit for easy display right out of the box","Made from durable 200 gsm semi-gloss coated paper","Hand-crafted wooden frame, produced in the UK"],
  ["Vibrant colors created with Mimaki UV Inks for stunning visuals.","Arrives ready to hang, complete with back and wire kit included.","Crafted from 200 gsm semi-gloss coated paper with a clear Perspex cover.","Hand-crafted wooden frame made in the UK with globally sourced materials."],
  ["Microwave-safe for easy reheating of beverages","Dishwasher-safe for convenient cleaning","Vibrant, crisp colors thanks to advanced printing techniques","Lead and BPA-free for a safe drinking experience"],
  ["Vibrant colors: Mimaki UV Inks provide bright and crisp colors","Ready to hang: arrives with back and wire hanging kit included","200 gsm semi-gloss coated paper and clear Perspex insert cover","Hand-crafted wooden frame, made in the UK"],
  ["Unique canvas coating for high-quality images","Sustainable product made from FSC certified renewable forests","Vibrant colors with latest printing techniques","Non-hazardous latex inks used for printing"],
  ["Vibrant colors with Mimaki UV Inks for bright designs","Ready to hang with included back and wire hanging kit","200 gsm semi-gloss coated paper and clear Perspex cover","Hand-crafted wooden frame made in the UK"],
  ["Vibrant colors with Mimaki UV Inks","Ready to hang with included wire hanging kit","200 gsm semi-gloss coated paper","Hand-crafted wooden frame"],
  ["Unique canvas coating with high quality images","Sustainable product made from FSC certified wood","Vibrant colors with latest printing techniques","Non-hazardous latex inks for safe printing"],
  ["Slim frame options in black, white, or walnut — MDF (Sensaria) or lightweight Ayous wood (Printify Choice)","Protective acrylic cover shields the print while keeping colors and linework clear","Built-in hanging hardware (Sensaria) or included hardware in the package (Printify Choice) for easy wall mounting","Sourced and produced across USA, Japan, and Latvia; adults-only product with careful packaging"],
  ["Vibrant Mimaki UV Inks for bright colors","Ready to hang with included hanging kit","200 gsm semi-gloss coated paper","Hand-crafted wooden frame"],
  ["Vibrant colors with Mimaki UV Inks","Ready to hang with included wire hanging kit","200 gsm semi-gloss coated paper with clear Perspex cover","Hand-crafted wooden frame"],
  ["Two paper options: fine art and semi-gloss","Pre-installed hanging hardware and rubber bumpers","Vibrant colors with latest printing techniques","100% pinewood frame with shatter-proof plexiglass"],
  ["Available in fine art and semi-gloss paper options.","Comes with pre-installed hanging hardware and rubber bumpers for easy display.","Features vibrant colors thanks to advanced printing techniques.","Constructed with a 100% real pinewood frame and shatter-proof plexiglass."],
  ["Available in fine art or semi-gloss paper options","Comes with pre-installed hanging hardware and rubber bumpers","Vibrant colors with bright and crisp printing techniques","100% pinewood frame with shatter-proof plexiglass"],
  ["Two paper options: fine art and semi-gloss","Pre-installed hanging hardware and rubber bumpers","Vibrant colors using latest printing techniques","100% pinewood frame with shatter-proof plexiglass"],
  ["Available in two paper options: fine art and semi-gloss","Pre-installed hanging hardware with rubber bumpers","Vibrant colors with the latest printing techniques","100% real pinewood frame with shatter-proof plexiglass"],
  ["Available in two paper options - fine art and semi-gloss","Pre-installed hanging hardware and rubber bumpers","Vibrant colors with latest printing techniques","100% pinewood frame with shatter-proof plexiglass"],
  ["Vibrant Mimaki UV printing for bright, true-to-design colors","200 gsm semi-gloss paper with clear Perspex cover for protection","Hand-crafted wooden frame with white mat for gallery look","Ready to hang — enclosed back and wire hanging kit included"],
  ["Giclée printing for vivid, long-lasting color","Natural white mount color that complements most artworks","Printed on 175gsm fine art paper; ships unframed (assembly required)"],
  ["Premium giclée printing for bright, fade-resistant colors","Textured 175gsm fine art paper for authentic, archival feel","Ships without protective outer frame; simple assembly required"],
  ["Archival giclée print for fade-resistant, vivid color","Printed on textured 175gsm fine art paper","2mm thick mountboard window in natural white","Ships without outer protective frame; minor assembly required"],
  ["Premium giclée print with bright, fade-resistant colors","Textured 175gsm fine art paper for authentic print feel","Thick 2mm window mount cut from natural-white mountboard","Arrives unframed; some simple assembly required"],
  ["Mountboard window frame for a premium look","Vibrant giclée print colors that won't fade","Printed on 175gsm fine art paper","Natural white frame color for a timeless look"],
  ["Giclée print with bright and intense colors","Thick 2mm window mountboard frame for a premium look","Printed on 175gsm fine art paper for quality and durability","Natural white frame color adds a classic touch"],
  ["Vibrant colors with crisp details","Ready to hang with included wire hanging kit","200 gsm semi-gloss coated paper with Perspex cover","Hand-crafted wooden frame"],
  ["Two paper choices: textured 310gsm fine art or bright 260gsm semi-gloss","Real pinewood frame with matte black finish and brown paper backing","Shatter-proof plexiglass cover with pre-installed hanging hardware and rubber bumpers","Assembled in the USA from globally sourced parts; vibrant, archival-quality printing"],
  ["Archival giclée printing for long-lasting, vivid color","Mounted in a 2mm textured natural-white window mount","Printed on 175gsm fine art paper","Ships without protective outer frame; simple assembly required"],
  ["Greenguard Gold certified latex inks for non-toxic, high-quality prints","Cotton-polyester canvas with proprietary matte coating for crisp detail","Stretched on radial pine frames from FSC-certified renewable forests","Options for horizontal, vertical, and square orientations; select shipping regions apply"],
  ["Choice of frames: MDF (black/white/walnut) or lightweight Ayous wood","Protective acrylic cover to guard the print","Built-in hanging hardware (Sensaria) or included hardware (Printify Choice)","Sourced components from USA, Japan, Latvia with adult-only age restriction"],
  ["Archival giclée printing for vivid, fade-resistant color","Textured 2mm window mount in natural white for a gallery look","Printed on 175gsm fine art paper with strong detail retention","Protective frame not included; light assembly required"],
  ["Greenguard Gold certified inks for highest-quality, safe color","Cotton-polyester composite canvas with proprietary matte coating","Sustainably sourced radial pine frame (FSC)","Non-toxic, non-flammable latex printing inks"],
  ["Two paper options: textured fine art (310 gsm) or bright semi-gloss (260 gsm)","100% pinewood matte black frame with brown paper backing and shatter-proof plexiglass","Pre-installed hanging hardware plus rubber bumpers for straight, wall-friendly placement","Vibrant, high-fidelity color reproduction using advanced printing techniques"],
  ["Archival giclée printing for vivid, long-lasting color","175gsm fine art paper with premium texture","2mm textured mountboard window in natural white","Ships unframed — protective outer frame not included; some assembly required"],
  ["Greenguard Gold certified inks for safe, archival color","Cotton-polyester canvas with proprietary matte coating for crisp detail","Sustainably sourced radial pine frame","Durable, non-toxic latex inks used in printing"],
  ["Choice of fine art (310 gsm) or semi-gloss (260 gsm) paper","100% pinewood matte black frame with brown paper backing","Shatter-proof plexiglass glazing for safety and clarity","Pre-installed hanging hardware plus rubber bumpers for protection and alignment"],
  ["Archival giclée print for bright, long-lasting color","Printed on 175gsm textured fine art paper","Ships with mount only — protective outer frame not included; some assembly required"],
  ["Greenguard Gold latex inks for high-quality, non-toxic reproduction","Cotton–polyester canvas composite with proprietary coating for vivid detail","Sustainably sourced radial pinewood frame","Available in several frame colors; domestic shipping for large sizes"],
  ["Two paper options: fine art (310 gsm) or semi-gloss (260 gsm)","100% pinewood frame with matte black finish and brown paper backing","Shatter-proof plexiglass front for safe display","Pre-installed hanging hardware and rubber bumpers for easy, level mounting"],
  ["Giclée print with bright, fade-resistant inks","Thick 2mm textured mountboard window frame in natural white","Printed on 175gsm fine art paper","Protective frame not included; some assembly required"],
  ["UL-certified Greenguard Gold inks for high-quality, safe prints","Sustainable radial pine frame from FSC-certified renewable forests","Non-toxic latex inks — durable and eco-friendly","Cotton-polyester canvas composite with proprietary coating for vibrant, crisp color"],
  ["Two paper options: fine art (310 gsm) or semi-gloss (260 gsm)","Matte black 100% pinewood frame with brown paper backing","Shatter-proof plexiglass front","Pre-installed hanging hardware with rubber bumpers"],
  ["Choice of two papers: 310 gsm fine art (textured) or 260 gsm semi-gloss (bright white)","100% real pinewood frame with matte black finish and brown paper backing","Shatter-proof plexiglass covering for safe, clear display","Pre-installed hanging hardware and rubber bumpers for secure, straight mounting"],
  ["Printed with archival inks for rich, smooth tones and vibrant color reproduction","Textured 285 gsm watercolor paper with a premium matte finish for a tactile, painterly look","Assembled in the USA from globally sourced parts; intended for indoor display","Production tolerance +/- 1/16\"; designed for long-lasting color on indoor walls"],
  ["Archival giclée print with bright, fade-resistant color","Printed on 175gsm fine art paper for textured detail","Thick 2mm window-cut mountboard in natural white","Ships unframed — protective frame not included; light assembly required"],
  ["Bright, accurate color reproduction with Mimaki UV inks","200 gsm semi-gloss paper for pencil texture and subtle sheen","Clear Perspex cover protects the print","Hand-crafted wooden frame; arrives ready to hang with wire kit"],
  ["Printed with premium archival inks for rich, smooth color and preserved detail","285gsm textured watercolor paper for a tactile, wallpaper-like finish","Premium textured matte surface that reduces glare and emphasizes brush and pencil marks","Assembled in the USA from globally sourced parts; slight size tolerance +/- 1/16\""],
  ["Matte, non-reflective coating for true-to-art viewing","Printed with UL-certified Greenguard Gold latex inks (non-toxic)","Stretched on FSC-certified radial pine frame from reclaimed wood","Cotton-poly canvas composite with proprietary coating for vibrant detail"],
  ["Textured 285gsm watercolor paper for a tactile, wallpaper-like finish","Premium archival inks for smooth tones and rich, lasting color","Matte, textured surface reduces glare and enhances detail","Assembled in the USA; slight size tolerance of +/- 1/16\""],
  ["High-quality Mimaki UV inks for bright, crisp color reproduction","200 gsm semi-gloss coated paper with clear Perspex protective cover","Hand-crafted wooden frame with enclosed back and wire hanging kit","Made in the UK from globally sourced parts; arrives ready to hang"],
  ["Bright, long-lasting color reproduction using Mimaki UV inks","Comes ready to hang with enclosed back and wire hanging kit","200 gsm semi-gloss paper protected by clear Perspex insert","Made in the UK from globally sourced parts"],
  ["Printed with premium archival inks for vibrant, smooth tones","Textured 285gsm watercolor paper with matte, wallpaper-like finish","Made for indoor display; assembled in the USA from global parts","Slight size tolerance (+/- 1/16\") due to production process"],
  ["Bright, accurate colors using Mimaki UV inks for crisp reproduction","Hand-crafted wooden frame with clear Perspex insert cover","Arrives ready to hang — enclosed back and wire hanging kit included","Printed on 200 gsm semi-gloss coated paper for rich detail"],
  ["Premium archival inks for smooth tones and vibrant, lasting color","Premium textured matte finish designed for indoor display","Assembled in the USA; small size variance tolerance of +/- 1/16\""],
  ["Vivid, long-lasting color reproduction using Mimaki UV inks","Hand-crafted wooden frame with clear Perspex protective cover","Printed on 200 gsm semi-gloss coated paper for crisp detail","Comes ready to hang with enclosed back and wire hanging kit"],
  ["Premium archival inks for rich, smooth color reproduction","Textured 285 gsm watercolor paper with a wallpaper-like feel","Premium textured matte finish—no glare, tactile surface","Made in the USA from globally sourced parts; indoor use only"],
  ["Two paper options: fine art (310 gsm) or semi‑gloss photo paper (260 gsm)","Matte black 100% pinewood frame with brown paper backing","Shatter‑proof plexiglass front for protection and clarity","Pre‑installed hanging hardware plus rubber bumpers to keep the frame straight"],
  ["Choice of fine art (310 gsm) or semi-gloss (260 gsm) paper","100% pinewood matte black frame with brown paper backing","Shatter-proof plexiglass front with pre-installed hanging hardware and rubber bumpers","Printed with vibrant, archival-quality inks; assembled in the USA"],
  ["Printed on textured 285gsm watercolor paper for a tactile, wallpaper-like surface","Premium archival inks deliver smooth tones and rich, vibrant colors","Matte textured finish designed for indoor display","Assembled in the USA; slight size tolerance of +/- 1/16\" due to production"],
  ["Printed with premium archival inks for smooth tones and rich, vibrant color","285gsm textured watercolor paper with a wallpaper-like tactile finish","Assembled in the USA from globally sourced parts; slight size tolerance of +/- 1/16\""],
  ["Two paper options: fine art (310 gsm) or semi-gloss (260 gsm)","100% pinewood matte black frame with brown paper backing","Shatter-proof plexiglass protection","Pre-installed hanging hardware with rubber bumpers"],
  ["Two paper choices: fine art (310 gsm) or semi-gloss photo paper (260 gsm)","100% pinewood matte black frame with brown paper backing and shatter-proof plexiglass","Pre-installed hanging hardware with rubber bumpers for level, wall-safe display","Vibrant, high-fidelity printing for crisp, true-to-design colors"],
  ["Printed with premium archival inks for smooth tones and rich, vibrant color","Textured 285 gsm watercolor paper with a premium matte finish","Intended for indoor display; assembled in the USA from globally sourced parts","Production tolerance +/- 1/16\" — slight size variations possible due to print process"],
  ["Vivid, high-definition color using Mimaki UV inks for crisp detail","Hand-crafted wooden frame with clear Perspex insert cover","Printed on 200 gsm semi-gloss coated paper for tactile depth","Comes ready to hang with enclosed back and wire hanging kit"],
  ["Printed on 285gsm textured watercolor paper for a tactile, wallpaper-like finish","Premium archival inks deliver smooth tones and rich, vibrant colors","Premium textured matte finish for an elegant, glare-free look — indoor use","Assembled in the USA; allow slight size tolerance of +/- 1/16\" due to production process"],
  ["Bright, faithful colors printed with Mimaki UV inks","Hand-crafted wooden frame with clear Perspex cover","200 gsm semi-gloss coated paper for crisp detail","Comes ready to hang — wire kit and enclosed back included"],
  ["Printed on 285 gsm textured watercolor paper for a tactile, artful finish","Premium archival inks deliver smooth tones and rich, lasting color","Premium textured matte finish reduces glare and enhances depth","Made for indoor display; assembled in the USA (size tolerance +/- 1/16\")"],
  ["Two paper finishes: textured fine art (310 gsm) or bright semi-gloss (260 gsm)","Matte black real pinewood frame with brown paper backing and shatter-proof plexiglass","Pre-installed top-hanging hardware plus rubber bumpers for straight, wall-safe installation","Assembled in the USA from globally sourced parts; vivid, high-fidelity color printing"],
  ["Printed with premium archival inks for smooth tones and rich colors","285 gsm textured watercolor paper for a tactile, wallpaper-like finish","Assembled in the USA; slight size tolerance +/- 1/16\" due to production"],
  ["Two paper options: fine art (310 gsm) or semi-gloss (260 gsm)","Matte black 100% pinewood frame with brown paper backing","Shatter-proof plexiglass glazing","Pre-installed hanging hardware with rubber bumpers"],
  ["Printed with archival inks for rich, smooth watercolor tones","Textured 285gsm watercolor paper with premium matte finish","Made for indoor display; assembled in the USA from global parts","Size tolerance ±1/16\" due to production process"],
  ["Choice of two papers: 310 gsm fine art paper or 260 gsm semi-gloss photo paper","100% real pinewood frame with matte black finish and brown paper backing","Shatter-proof plexiglass cover with pre-installed hanging hardware and rubber bumpers","Assembled in the USA from globally sourced parts; vibrant, crisp color reproduction"],
  ["Printed with archival inks for smooth tones and rich, lasting color","Textured 285 gsm watercolor paper for a tactile, high-quality finish","Premium textured matte surface that reduces glare and enhances brushwork detail","Printed and assembled in the USA; small production tolerance +/- 1/16\" for dimensions"],
  ["Vivid, long-lasting color reproduction using Mimaki UV inks","Hand-crafted wooden frame with clear Perspex protective cover","Printed on 200 gsm semi-gloss coated paper for crisp detail","Arrives ready to hang with enclosed back and wire hanging kit"],
  ["Printed on 285 gsm textured watercolor paper with a wallpaper-like texture","Premium archival inks for smooth tones and rich, vibrant colors","Textured matte finish for a refined, artisanal look","Made in the USA from globally sourced parts; indoor use only"],
  ["Bright, long-lasting color reproduction with Mimaki UV inks","Hand-crafted wooden frame with clear Perspex insert","200 gsm semi-gloss coated paper for rich texture","Comes ready to hang with enclosed back and wire kit"],
  ["Premium 285gsm textured watercolor paper for tactile, wallpaper-like feel","Archival pigment inks for smooth tones and rich, lasting color","Premium textured matte finish to reduce glare and emphasize paper tooth","Assembled in the USA; small size tolerance +/- 1/16\" due to production"],
];

const WORKS: Record<string, Work> = {
  "chateau-de-blois-staircase": ["Château de Blois Staircase","the spiral staircase tower of the Château de Blois drawn in ink and ochre wash on an antique French book page","Blois, France","Loire Valley, France","Ink and wash on antique book page",["architecture","travel"],"france"],
  "carnavalet-column-capital": ["Carnavalet Column Capital","a carved column capital from the gardens of the Musée Carnavalet drawn in ink on a stained antique book page","Paris, France","Paris, France","Ink on antique book page",["architecture","travel"],"france"],
  "carnavalet-column-capital-night": ["Carnavalet Column Capital, Night","a carved column capital from the Musée Carnavalet drawn in white line on a deep blue ground","Paris, France","Paris, France","White ink drawing on blue",["architecture","travel"],"france"],
  "palais-royal-paris": ["Palais Royal, Paris","a Palais Royal façade drawn in ink across an antique French book page","Paris, France","Paris, France","Ink on antique book page",["architecture","travel"],"france"],
  "place-des-vosges-paris": ["Place des Vosges, Paris","a Place des Vosges pavilion with its steep slate roof above a patterned plan, drawn on an antique book page","Paris, France","Paris, France","Ink on antique book page",["architecture","travel"],"france"],
  "place-des-vosges-night": ["Place des Vosges, Night","a Place des Vosges pavilion drawn in white line on a torn deep-blue ground","Paris, France","Paris, France","White ink drawing on blue",["architecture","travel"],"france"],
  "pantheon-dome-paris": ["Panthéon Dome, Paris","the dome of the Panthéon in Paris beside a small floor plan, drawn in ink on an antique book page","Paris, France","Paris, France","Ink on antique book page",["architecture","travel"],"france"],
  "place-vendome-paris": ["Place Vendôme, Paris","a Place Vendôme town-house façade in ink and soft wash on an antique book page","Paris, France","Paris, France","Ink and wash on antique book page",["architecture","travel"],"france"],
  "versailles-gardens-vignettes": ["Versailles Gardens Vignettes","a grid of twelve small ink sketches of statues and urns from the gardens of Versailles on an antique book page","Versailles, France","Île-de-France, France","Ink on antique book page",["architecture","travel"],"france"],
  "vignettes-narbonne-to-barcelona": ["Vignettes, Narbonne to Barcelona","fifteen small ink sketches of towers and rooftops drawn on the road from Narbonne to Barcelona","Narbonne to Barcelona","France and Spain","Ink sketches",["architecture","travel"],"france"],
  "dancing-in-the-pantheon": ["Dancing in the Panthéon","a dancer in a red dress beneath the ink-drawn arches and dome of the Panthéon in Paris","Paris, France","Paris, France","Ink drawing and collage",["architecture","travel"],"france"],
  "dancing-jazz-in-the-pantheon": ["Dancing Jazz in the Panthéon","a dancer in turquoise beneath the dome of the Panthéon, drawn in white line on a midnight-blue ground","Paris, France","Paris, France","White ink drawing and collage",["architecture","travel"],"france"],
  "notre-dame-de-paris-nave": ["Notre-Dame de Paris, Nave","the soaring Gothic vaults of Notre-Dame de Paris drawn in black ink on cream paper","Paris, France","Paris, France","Ink drawing",["architecture","travel"],"france"],
  "medieval-gate-sainte-eulalie-de-cernon": ["Medieval Gate, Sainte-Eulalie-de-Cernon","a fortified medieval gate and stone houses sketched in pencil with blue and ochre wash","Sainte-Eulalie-de-Cernon, France","Aveyron, France","Pencil and wash",["architecture","travel"],"france"],
  "medieval-door-louvre": ["Medieval Door, Louvre","a Romanesque arched doorway from the Louvre drawn in ink on a torn sheet of plum-coloured paper","Paris, France","Paris, France","Ink on torn paper",["architecture","travel"],"france"],
  "medieval-door-louvre-violet": ["Medieval Door, Louvre (Violet)","a Romanesque arched doorway from the Louvre drawn in violet line on a blue-green ground","Paris, France","Paris, France","Ink drawing with colour wash",["architecture","travel"],"france"],
  "chapelle-saint-roch-conques-lane": ["Chapelle Saint-Roch, Conques: The Lane","a sepia drawing of a steep lane and stone buildings in Conques on ruled brown paper","Conques, France","Aveyron, France","Sepia drawing on brown paper",["architecture","travel"],"france"],
  "chapelle-saint-roch-conques-tower": ["Chapelle Saint-Roch, Conques: The Bell Tower","a sepia drawing of a chapel bell tower in Conques on ruled brown paper","Conques, France","Aveyron, France","Sepia drawing on brown paper",["architecture","travel"],"france"],
  "conques-gateway": ["Conques Gateway","a sepia drawing of a rounded stone gateway in Conques on brown paper","Conques, France","Aveyron, France","Sepia drawing on brown paper",["architecture","travel"],"france"],
  "stepped-lane-saintes": ["Stepped Lane, Saintes","a pencil drawing of a stepped stone lane climbing between old walls in Saintes","Saintes, France","Charente-Maritime, France","Pencil drawing",["architecture","travel"],"saintes"],
  "chateau-de-chambord": ["Château de Chambord","a turreted château tower drawn in ink and ochre wash over an antique French book page","Chambord, France","Loire Valley, France","Ink and wash on antique book page",["architecture","travel"],"france"],
  "arrieta-wind-toy-lanzarote": ["Arrieta Wind Toy, Lanzarote","a wind sculpture of blue vanes rising above red rooftops in Arrieta, in ink and collage","Arrieta, Lanzarote","Canary Islands, Spain","Ink drawing and collage",["architecture","travel"],"lanzarote"],
  "arrieta-wind-toy-no-2-lanzarote": ["Arrieta Wind Toy No. 2, Lanzarote","a white wind sculpture sketched in ink over a printed book page","Arrieta, Lanzarote","Canary Islands, Spain","Ink on printed page",["architecture","travel"],"lanzarote"],
  "mirador-salinas-de-janubio": ["Mirador Salinas de Janubio, Lanzarote","two timber windmill towers at the Janubio salt pans in black ink over a printed page","Salinas de Janubio, Lanzarote","Canary Islands, Spain","Ink on printed page",["architecture","travel"],"lanzarote"],
  "mirador-salinas-de-janubio-no-3": ["Mirador Salinas de Janubio No. 3, Lanzarote","a timber windmill tower in ink with torn black and grey paper","Salinas de Janubio, Lanzarote","Canary Islands, Spain","Ink drawing and collage",["architecture","travel"],"lanzarote"],
  "mirador-salinas-de-janubio-no-5": ["Mirador Salinas de Janubio No. 5, Lanzarote","a fine line drawing of a timber windmill tower above the Janubio salt pans","Salinas de Janubio, Lanzarote","Canary Islands, Spain","Ink drawing",["architecture","travel"],"lanzarote"],
  "parroquia-de-san-gines-lanzarote": ["Parroquia de San Ginés, Lanzarote","the bell tower of San Ginés church framed by palm fronds, in black ink on cream","Arrecife, Lanzarote","Canary Islands, Spain","Ink drawing",["architecture","travel"],"lanzarote"],
  "parroquia-de-san-gines-on-text": ["Parroquia de San Ginés on Text, Lanzarote","the bell tower of San Ginés church and palm fronds in black ink over a printed newspaper page","Arrecife, Lanzarote","Canary Islands, Spain","Ink on printed page",["architecture","travel"],"lanzarote"],
  "black-jazz": ["Black Jazz","a photograph of a twisting driftwood branch against a black background","Long Island, Bahamas","Long Island, Bahamas","Photograph",["bahamas","nature","coastal"],"driftwood"],
  "white-jazz": ["White Jazz","a photograph of a twisting driftwood branch against a white background","Long Island, Bahamas","Long Island, Bahamas","Photograph",["bahamas","nature","coastal"],"driftwood"],
  "driftwood-white-flames": ["Driftwood White Flames","a photograph of a tangled driftwood root against white","Long Island, Bahamas","Long Island, Bahamas","Photograph",["bahamas","nature","coastal"],"driftwood"],
  "driftwood-black-flames": ["Driftwood Black Flames","a photograph of a tangled driftwood root against black","Long Island, Bahamas","Long Island, Bahamas","Photograph",["bahamas","nature","coastal"],"driftwood"],
  "driftwood-on-long-island-beach": ["Driftwood on Long Island Beach","a driftwood root shown twice, once on a white panel and once on black","Long Island, Bahamas","Long Island, Bahamas","Photograph",["bahamas","nature","coastal"],"driftwood"],
  "driftwood-dancing-long-island": ["Driftwood Dancing, Long Island","two driftwood branches mirrored across white and black panels","Long Island, Bahamas","Long Island, Bahamas","Photograph",["bahamas","nature","coastal"],"driftwood"],
  "the-flaneurs-window": ["The Flâneur’s Window","a weathered window with open shutters in charcoal greys and pale blue","Studio series","Windows series","Mixed media",["architecture"],"windows"],
  "the-philosophers-window": ["The Philosopher’s Window","a dark, heavily textured window in charcoal and black","Studio series","Windows series","Mixed media",["architecture"],"windows"],
  "dreamers-window": ["Dreamer’s Window","a dark abstract window with streaks of white, blue and red","Studio series","Windows series","Mixed media",["architecture"],"windows"],
  "30000ft-on-a-balcony": ["30,000 ft, on a Balcony","an abstract collage of coloured paper strips, tape and bold ink marks","Studio series","Abstract collage","Mixed media collage",["travel"],"windows"],
  "abaco-bahamas-seashells": ["Abaco Seashells, Bahamas","ink drawings of a conch and spiral shells with red line work","Abaco, Bahamas","The Bahamas","Ink drawing",["bahamas","coastal","nature"],"shells"],
  "nassau-bahamas-seashells": ["Nassau Seashells, Bahamas","layered seashells in soft red and grey washes over printed text","Nassau, Bahamas","The Bahamas","Mixed media drawing",["bahamas","coastal","nature"],"shells"],
  "long-island-bahamas-seashells": ["Long Island Seashells, Bahamas","a spiral shell, a scallop and a starfish drawn in graphite","Long Island, Bahamas","The Bahamas","Graphite drawing",["bahamas","coastal","nature"],"shells"],
  "exuma-bahamas-seashells": ["Exuma Seashells, Bahamas","a cluster of seashells in graphite with a single red accent","Exuma, Bahamas","The Bahamas","Graphite drawing",["bahamas","coastal","nature"],"shells"],
  "eleuthera-bahamas-seashells": ["Eleuthera Seashells, Bahamas","a tall spiral shell striped in purple and orange above a pile of small shells","Eleuthera, Bahamas","The Bahamas","Ink and colour drawing",["bahamas","coastal","nature"],"shells"],
  "san-salvador-seashells-bahamas": ["San Salvador Seashells, Bahamas","a dark spiral shell above a red conch on a grey-green ground","San Salvador, Bahamas","The Bahamas","Mixed media drawing",["bahamas","coastal","nature"],"shells"],
  "casuarina-branch-bahamas": ["Casuarina Branch, Bahamas","a casuarina branch leaning over a calm beach, drawn in black ink","Long Island, Bahamas","The Bahamas","Photo-sketch drawing",["bahamas","coastal","nature"],"beach"],
  "misty-beach-bahamas": ["Misty Beach, Bahamas","a quiet bay under low clouds with a palm at the water’s edge","Long Island, Bahamas","The Bahamas","Photo-sketch drawing",["bahamas","coastal","nature"],"beach"],
  "bahamas-style-beach-house": ["Bahamas Style","a wooden beach house with steps and a coconut palm, drawn in black line","Long Island, Bahamas","The Bahamas","Photo-sketch drawing",["bahamas","coastal","nature"],"beach"],
  "coconut-tree-beach-bahamas": ["Coconut Tree Beach, Bahamas","a coconut palm and a bench beside the water on a Bahamian beach","Long Island, Bahamas","The Bahamas","Photo-sketch drawing",["bahamas","coastal","nature"],"beach"],
  "coconut-branches-dancing-bahamas": ["Coconut Branches Dancing, Bahamas","palm fronds framing a small island on the horizon","Long Island, Bahamas","The Bahamas","Photo-sketch drawing",["bahamas","coastal","nature"],"beach"],
  "lochabar-beach-bahamas": ["Lochabar Beach, Long Island","a palm-lined shore curving along Lochabar Beach","Lochabar Beach, Long Island, Bahamas","The Bahamas","Photo-sketch drawing",["bahamas","coastal","nature"],"beach"],
  "casuarina-trees-kissing-bahamas": ["Casuarina Trees Kissing, Bahamas","two casuarina branches meeting above small boats at anchor","Long Island, Bahamas","The Bahamas","Photo-sketch drawing",["bahamas","coastal","nature"],"beach"],
  "deconstruction-in-decaying-buildings": ["Deconstruction in Decaying Buildings","an abstract black-and-white image of broken building fragments and wires","Studio series","Deconstruction series","Monochrome mixed media",["architecture"],"decon"],
  "deconstruction-in-decaying-buildings-a": ["Deconstruction in Decaying Buildings: A","a black-and-white abstract of torn surfaces and beams from a decaying building","Studio series","Deconstruction series","Monochrome mixed media",["architecture"],"decon"],
  "deconstruction-in-decaying-buildings-c": ["Deconstruction in Decaying Buildings: C","a stark black-and-white abstract of hanging fragments and a broken wall","Studio series","Deconstruction series","Monochrome mixed media",["architecture"],"decon"],
  "coastal-vibe-fuerteventura": ["Coastal Vibe, Fuerteventura","a Fuerteventura village lane with white houses and a palm under a clouded sky","Fuerteventura, Canary Islands","Canary Islands, Spain","Mixed media collage",["fuerteventura","coastal","travel"],"fuerte"],
  "coastal-shells-red-conch": ["Coastal Shells, Red Conch","a still life of a red conch and scallop shells on a beach with turquoise water behind","Coastal still life","Seashell series","Coloured drawing",["coastal","nature"],"shellart"],
  "seashells-by-the-tide": ["Seashells by the Tide","conch and scallop shells in red and grey gathered at the edge of the sea","Coastal still life","Seashell series","Coloured drawing",["coastal","nature"],"shellart"],
  "seashell-gathering": ["Seashell Gathering","a large spiral shell among smaller red and grey shells on the sand","Coastal still life","Seashell series","Coloured drawing",["coastal","nature"],"shellart"],
  "coastal-shells-still-life": ["Coastal Shells Still Life","red and grey seashells arranged on a beach with the sea beyond","Coastal still life","Seashell series","Coloured drawing",["coastal","nature"],"shellart"],
  "seashell-and-palms": ["Seashell and Palms","a tall spiral shell on the sand with palm trees in soft pink and teal","Coastal still life","Seashell series","Coloured drawing",["coastal","nature"],"shellart"],
  "whispers-beneath-the-ash": ["Whispers Beneath the Ash","an orange leaf resting on two stacked grey stones against white","Studio series","Still life","Photograph",["nature"],"stone"],
  "whispers-beneath-the-ash-landscape": ["Whispers Beneath the Ash, Landscape","an orange leaf curved over two stacked grey stones, in a wide format","Studio series","Still life","Photograph",["nature"],"stone"],
  "echoes-from-the-past": ["Echoes from the Past","a collage of architectural fragments in red, blue and ochre over printed text","Studio series","Architectural collage","Mixed media collage",["architecture","travel"],"collage"],
  "guggenheim-bilbao-collage": ["Guggenheim Museum Bilbao","the curving metal forms of the Guggenheim Museum Bilbao in ink line and grey wash with yellow and orange accents","Bilbao, Spain","Basque Country, Spain","Ink drawing and collage",["gaudi-and-modern-landmarks","architecture","travel"],"collage"],
  "parc-de-la-villette-blue": ["Parc de la Villette, Blue","a Parc de la Villette folly sketched in ink beneath a torn field of deep blue","Paris, France","Paris, France","Ink drawing and collage",["gaudi-and-modern-landmarks","architecture","travel"],"collage"],
  "parc-de-la-villette-red": ["Parc de la Villette, Red","a Parc de la Villette folly sketched in ink beneath a torn red shape","Paris, France","Paris, France","Ink drawing and collage",["gaudi-and-modern-landmarks","architecture","travel"],"collage"],
  "fragments-of-a-vanishing-grid": ["Fragments of a Vanishing Grid","dark angular planes with blue and violet glass-like facets","Studio series","Urban collage series","Geometric collage",["architecture"],"urban"],
  "urban-decay": ["Urban Decay","an abstract building of black planes with pale blue and lilac facets","Studio series","Urban collage series","Geometric collage",["architecture"],"urban"],
  "fragments-of-a-vanishing-grid-ii": ["Fragments of a Vanishing Grid II","a pavilion-like form of dark planes, glass blues and soft violet","Studio series","Urban collage series","Geometric collage",["architecture"],"urban"],
  "architectural-urban-collage": ["Architectural Urban Collage","overlapping dark planes opening onto a violet city view","Studio series","Urban collage series","Geometric collage",["architecture"],"urban"],
  "architectural-urban-perspective": ["Architectural Urban Perspective","a faceted glass form in blue and violet between black diagonals","Studio series","Urban collage series","Geometric collage",["architecture"],"urban"],
  "urban-cityscape-fragments": ["Urban Cityscape Fragments","stacked concrete terraces and stairs with a distant tower, in ochre and deep blue","Studio series","Urban collage series","Architectural collage",["architecture"],"urban"],
  "urban-fragments": ["Urban Fragments","an imagined interior of stairs and suspended volumes in warm ochre and navy","Studio series","Urban collage series","Architectural collage",["architecture"],"urban"],
  "urban-illusions": ["Urban Illusions","modernist blocks and a distant skyscraper at dusk in ochre and navy","Studio series","Urban collage series","Architectural collage",["architecture"],"urban"],
  "urbanscape": ["Urbanscape","a modernist building of stacked coloured volumes on a dark street","Studio series","Urban collage series","Architectural collage",["architecture"],"urban"],
  "fuerteventura-coastal-sunset": ["Fuerteventura Coastal Sunset","a Fuerteventura coast with a palm, a windmill and a volcano in black and orange","Fuerteventura, Canary Islands","Canary Islands, Spain","Mixed media collage",["fuerteventura","coastal","travel"],"fuerte"],
  "fuerteventura-red-coastal-collage": ["Fuerteventura Red Coastal Collage","blocks of red, black and cream with palms and a volcano","Fuerteventura, Canary Islands","Canary Islands, Spain","Mixed media collage",["fuerteventura","coastal","travel"],"fuerte"],
  "fuerteventura-coastal-collage": ["Fuerteventura Coastal Collage","waves and a palm in grey crossed by bands of red","Fuerteventura, Canary Islands","Canary Islands, Spain","Mixed media collage",["fuerteventura","coastal","travel"],"fuerte"],
  "fuerteventura-sunset-coast": ["Fuerteventura Sunset Coast","an orange sun above a rocky coastline in ochre and black","Fuerteventura, Canary Islands","Canary Islands, Spain","Mixed media collage",["fuerteventura","coastal","travel"],"fuerte"],
  "fuerteventura-tropical-cityscape": ["Fuerteventura Tropical Cityscape","white village houses and palms with blocks of red and navy","Fuerteventura, Canary Islands","Canary Islands, Spain","Mixed media collage",["fuerteventura","coastal","travel"],"fuerte"],
  "fuerteventura-collage": ["Fuerteventura Collage","bands of palms, hills and sea in navy, pink and red","Fuerteventura, Canary Islands","Canary Islands, Spain","Mixed media collage",["fuerteventura","coastal","travel"],"fuerte"],
  "fuerteventura-canary-island-coastal-collage": ["Fuerteventura Canary Island Coastal Collage","a tower, palms and hills in navy with blocks of red","Fuerteventura, Canary Islands","Canary Islands, Spain","Mixed media collage",["fuerteventura","coastal","travel"],"fuerte"],
  "basilica-de-san-juan-de-banos": ["Basílica de San Juan de Baños","the horseshoe-arched porch of the Basílica de San Juan de Baños in ink with a torn ochre photograph","San Juan de Baños, Spain","Castile and León, Spain","Ink drawing and collage",["architecture","travel"],"collage"],
  "abbaye-aux-dames-bell-tower": ["Abbaye aux Dames Bell Tower","a finely stippled ink drawing of the conical bell tower of the Abbaye aux Dames","Saintes, France","Charente-Maritime, France","Stippled ink drawing",["architecture","travel"],"saintes"],
  "tourelle-abbaye-aux-dames": ["Tourelle, Abbaye aux Dames","a stippled ink drawing of a small corner turret on the Abbaye aux Dames","Saintes, France","Charente-Maritime, France","Stippled ink drawing",["architecture","travel"],"saintes"],
  "casa-batllo-facade": ["Casa Batlló Façade","the bone-like balconies and windows of Gaudí’s Casa Batlló in ink on a tan ground","Barcelona, Spain","Catalonia, Spain","Ink drawing on tan paper",["gaudi-and-modern-landmarks","architecture","travel"],"gaudi"],
  "gaudi-tower-casa-batllo": ["Gaudí Tower, Casa Batlló","a tiled turret topped with a cross, seen from below, in ink on tan paper","Barcelona, Spain","Catalonia, Spain","Ink drawing on tan paper",["gaudi-and-modern-landmarks","architecture","travel"],"gaudi"],
  "casa-batllo-rooftop": ["Casa Batlló Rooftop","the scaled dragon-back roof and cross-topped spire of Casa Batlló in black ink on kraft paper","Barcelona, Spain","Catalonia, Spain","Ink drawing on kraft paper",["gaudi-and-modern-landmarks","architecture","travel"],"gaudi"],
  "parc-guell-colonnade": ["Parc Güell Colonnade","the leaning stone columns of a Parc Güell viaduct in ink on torn kraft paper","Barcelona, Spain","Catalonia, Spain","Ink drawing on kraft paper",["gaudi-and-modern-landmarks","architecture","travel"],"gaudi"],
  "abbaye-aux-dames-steeple": ["Abbaye aux Dames Steeple","the scaled stone steeple of the Abbaye aux Dames in black ink on pale yellow paper","Saintes, France","Charente-Maritime, France","Ink drawing",["architecture","travel"],"saintes"],
  "abbaye-aux-dames-courtyard": ["Abbaye aux Dames Courtyard","the Romanesque abbey church and its courtyard in ink with green and violet wash","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
  "abbaye-aux-dames-on-a-book-page": ["Abbaye aux Dames on a Book Page","the Abbaye aux Dames drawn in ink over an antique printed page","Saintes, France","Charente-Maritime, France","Ink on antique book page",["architecture","travel"],"saintes"],
  "arch-of-germanicus": ["Arch of Germanicus","the Roman Arch of Germanicus in Saintes in ink with a green wash","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
  "arch-of-germanicus-study-sheet": ["Arch of Germanicus, Study Sheet","the Roman Arch of Germanicus with measured notes, in green and violet wash","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
  "les-arenes-de-saintes": ["Les Arènes de Saintes","the ruins of the Roman amphitheatre with a church spire above, in ink on a warm orange wash","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
  "les-arenes-de-saintes-on-a-book-page": ["Les Arènes de Saintes on a Book Page","the Roman amphitheatre of Saintes drawn in ink over an antique printed page","Saintes, France","Charente-Maritime, France","Ink on antique book page",["architecture","travel"],"saintes"],
  "les-arenes-de-saintes-through-the-arch": ["Les Arènes de Saintes, Through the Arch","the amphitheatre and a distant spire seen through a stone archway, in green wash","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
  "crypt-of-saint-eutrope-study-sheet": ["Crypt of Saint-Eutrope, Study Sheet","a measured study of the Romanesque crypt of Saint-Eutrope with elevations and a capital detail","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
  "crypt-of-saint-eutrope-study-sheet-square": ["Crypt of Saint-Eutrope, Square Study Sheet","the crypt of Saint-Eutrope above rows of arcade and capital studies","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
  "crypt-of-saint-eutrope": ["Crypt of Saint-Eutrope","the Romanesque vaults and heavy columns of the crypt of Saint-Eutrope in green wash","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
  "crypt-of-saint-eutrope-wide-view": ["Crypt of Saint-Eutrope, Wide View","a wide view down the vaulted crypt of Saint-Eutrope in dark green wash","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
  "saint-eutrope-spire": ["Saint-Eutrope Spire","the Gothic spire of the Basilica of Saint-Eutrope in green ink over a pink wash","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
  "saint-pierre-cathedral-on-a-book-page": ["Saint-Pierre Cathedral on a Book Page","the west tower of Saint-Pierre Cathedral in Saintes drawn in ink over an antique printed page","Saintes, France","Charente-Maritime, France","Ink on antique book page",["architecture","travel"],"saintes"],
  "saint-pierre-cathedral-green-wash": ["Saint-Pierre Cathedral, Green Wash","the domed tower of Saint-Pierre Cathedral rising between dark trees, in green wash","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
  "saint-pierre-cathedral-rose-wash": ["Saint-Pierre Cathedral, Rose Wash","the domed tower of Saint-Pierre Cathedral among trees on layered rose-toned paper","Saintes, France","Charente-Maritime, France","Ink and watercolour wash",["architecture","travel"],"saintes"],
};

const ROWS: Row[] = [
  [28619814,"watercolor-cathedral-saint-pierre-saintes-france-art-poster-textured-matte-architectural-print","saint-pierre-cathedral-rose-wash","Watercolour Paper Print","watercolour-paper-print",11,12,"25.02","45.52",["8″ × 8″","10″ × 10″","12″ × 12″","16″ × 16″","18″ × 18″","20″ × 20″","23″ × 23″","24″ × 24″"],99],
  [28619775,"saint-pierre-cathedral-watercolor-poster-framed-art-print-of-saintes-france","saint-pierre-cathedral-rose-wash","Framed Poster","framed-poster",4,5,"90.23","141.31",["16″ × 16″","24″ × 24″","30″ × 30″"],98],
  [28619728,"saint-pierre-cathedral-watercolor-poster-architectural-sketch-matte-print","saint-pierre-cathedral-green-wash","Watercolour Paper Print","watercolour-paper-print",11,12,"25.02","45.52",["8″ × 8″","10″ × 10″","12″ × 12″","16″ × 16″","18″ × 18″","20″ × 20″","23″ × 23″","24″ × 24″"],97],
  [28619669,"saint-pierre-cathedral-saintes-france-watercolor-architectural-poster","saint-pierre-cathedral-green-wash","Framed Poster","framed-poster",4,5,"90.23","90.23",["16″ × 16″","24″ × 24″","30″ × 30″"],96],
  [28619633,"vintage-saint-pierre-cathedral-watercolor-poster-saintes-france-matte-art-print","saint-pierre-cathedral-on-a-book-page","Watercolour Paper Print","watercolour-paper-print",11,12,"23.94","68.46",["8″ × 10″","8″ × 11″","9″ × 11″","9″ × 12″","10″ × 13″","11″ × 14″","11″ × 16″","11″ × 17″","12″ × 16″","14″ × 18″","16″ × 20″","16″ × 24″","17″ × 20″","18″ × 24″","20″ × 24″","20″ × 28″","20″ × 30″","22″ × 28″","22″ × 30″","24″ × 36″","30″ × 40″","36″ × 48″","36″ × 54″"],95],
  [28619581,"saintes-cathedrale-saint-pierre-architectural-sketch-poster-framed-paper-poster","saint-pierre-cathedral-on-a-book-page","Framed Poster","framed-poster",3,3,"59.33","203.48",["6″ × 8″","8″ × 10″","11″ × 14″","12″ × 18″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],94],
  [28606118,"saint-eutrope-crypt-watercolor-matte-poster-textured-sketch-of-saintes-france","crypt-of-saint-eutrope-wide-view","Watercolour Paper Print","watercolour-paper-print",11,12,"23.94","172.77",["11″ × 8″","12″ × 9″","13″ × 10″","14″ × 11″","16″ × 11″","16″ × 12″","18″ × 14″","19″ × 13″","20″ × 16″","24″ × 18″","24″ × 20″","28″ × 20″","28″ × 22″","30″ × 22″","40″ × 30″","48″ × 36″"],91],
  [28595926,"framed-poster-cathedral-sainteutrope-crypt-saintes-france","crypt-of-saint-eutrope-wide-view","Framed Poster","framed-poster",3,3,"59.33","210.12",["8″ × 6″","10″ × 8″","14″ × 11″","18″ × 12″","20″ × 16″","24″ × 18″","30″ × 20″","32″ × 24″","36″ × 24″","40″ × 28″"],90],
  [28595787,"crypt-of-saint-eutrope-in-saintes-france-architectural-watercolor-poster-medieval-cathedral-sketch-print","crypt-of-saint-eutrope-study-sheet-square","Watercolour Paper Print","watercolour-paper-print",11,12,"25.02","61.85",["8″ × 8″","10″ × 10″","12″ × 12″","16″ × 16″","18″ × 18″","20″ × 20″","23″ × 23″","24″ × 24″"],87],
  [28595757,"saint-eutrope-cathedral-crypt-architectural-sketch-framed-poster","crypt-of-saint-eutrope-study-sheet-square","Framed Poster","framed-poster",4,5,"93.84","190.54",["16″ × 16″","24″ × 24″","30″ × 30″"],86],
  [28595714,"crypt-of-saint-eutrope-watercolor-matte-poster-sketch-art-print-of-saintes-france","crypt-of-saint-eutrope","Watercolour Paper Print","watercolour-paper-print",11,12,"25.02","52.73",["8″ × 8″","10″ × 10″","12″ × 12″","16″ × 16″","18″ × 18″","20″ × 20″","23″ × 23″","24″ × 24″"],89],
  [28595697,"saint-eutrope-crypt-architectural-sketch-framed-poster","crypt-of-saint-eutrope","Framed Poster","framed-poster",4,5,"90.23","183.21",["16″ × 16″","24″ × 24″","30″ × 30″"],88],
  [28580492,"watercolor-cathedral-of-saint-eutrope-matte-art-print-textured-poster","saint-eutrope-spire","Watercolour Paper Print","watercolour-paper-print",11,12,"23.94","129.48",["8″ × 10″","8″ × 11″","9″ × 11″","9″ × 12″","11″ × 14″","12″ × 16″","14″ × 18″","16″ × 20″","17″ × 20″","18″ × 24″","20″ × 24″","22″ × 28″","22″ × 30″","30″ × 40″","36″ × 48″","36″ × 54″"],93],
  [28577947,"saintes-cathedral-saint-eutrope-architectural-sketch-framed-poster","saint-eutrope-spire","Framed Poster","framed-poster",3,3,"59.33","203.48",["6″ × 8″","8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","24″ × 32″","28″ × 40″"],92],
  [28577766,"crypt-sainte-eutrope-architectural-watercolor-poster","crypt-of-saint-eutrope-study-sheet","Watercolour Paper Print","watercolour-paper-print",11,12,"23.94","172.77",["10″ × 8″","11″ × 8″","11″ × 9″","12″ × 9″","13″ × 10″","14″ × 11″","16″ × 12″","18″ × 14″","20″ × 16″","24″ × 18″","24″ × 20″","28″ × 20″","28″ × 22″","30″ × 22″","40″ × 30″","48″ × 36″"],85],
  [28577592,"architectural-sketch-framed-poster-saint-eutrope-cyrpt-saintes-france-vintage-cathedral-blueprint-art-print","crypt-of-saint-eutrope-study-sheet","Framed Poster","framed-poster",3,3,"59.33","321.85",["8″ × 6″","10″ × 8″","14″ × 11″","20″ × 16″","24″ × 18″","32″ × 24″","40″ × 28″"],84],
  [28575438,"roman-amphitheater-watercolor-poster-les-arenes-de-saintes-architectural-print","les-arenes-de-saintes-through-the-arch","Framed Poster","framed-poster",3,3,"59.33","321.85",["6″ × 8″","11″ × 14″","12″ × 18″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],83],
  [28575373,"les-arenes-de-saintes-saintes-france-vintage-watercolor-archway-poster-textured-matte-landscape-print","les-arenes-de-saintes-through-the-arch","Watercolour Paper Print","watercolour-paper-print",11,12,"23.94","145.06",["8″ × 11″","9″ × 12″","11″ × 16″","11″ × 17″","12″ × 18″","13″ × 19″","16″ × 24″","18″ × 24″","20″ × 28″","20″ × 30″","22″ × 30″","24″ × 36″","30″ × 40″","36″ × 48″","36″ × 54″"],82],
  [28575257,"les-arenes-de-saintes-saintes-france-vintage-watercolor-castle-poster","les-arenes-de-saintes-on-a-book-page","Watercolour Paper Print","watercolour-paper-print",11,12,"23.94","145.06",["8″ × 11″","9″ × 12″","11″ × 16″","11″ × 17″","12″ × 18″","13″ × 19″","16″ × 24″","20″ × 28″","20″ × 30″","22″ × 30″","24″ × 36″","36″ × 48″","36″ × 54″"],81],
  [28575225,"framed-paper-poster-sketch-of-les-arenes-de-saintes-vintage-text-paper","les-arenes-de-saintes-on-a-book-page","Framed Poster","framed-poster",3,3,"59.33","321.85",["6″ × 8″","8″ × 10″","11″ × 14″","12″ × 18″","16″ × 20″","18″ × 24″","24″ × 32″","24″ × 36″","28″ × 40″"],80],
  [28575185,"les-arenes-de-saintes-watercolor-matte-poster-roman-amphitheater-saintes-france","les-arenes-de-saintes","Watercolour Paper Print","watercolour-paper-print",11,12,"23.94","172.77",["8″ × 10″","8″ × 11″","9″ × 11″","9″ × 12″","10″ × 13″","11″ × 14″","11″ × 16″","12″ × 16″","12″ × 18″","14″ × 18″","16″ × 20″","16″ × 24″","17″ × 20″","18″ × 24″","20″ × 24″","20″ × 28″","22″ × 28″","22″ × 30″","24″ × 36″","30″ × 40″","36″ × 48″","36″ × 54″"],78],
  [28575107,"framed-poster-architectural-sketch-les-arenes-de-saintes-roman-amphitheater","les-arenes-de-saintes","Framed Poster, Black Pinewood Frame","framed-poster-black-frame",3,3,"59.33","321.85",["6″ × 8″","8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","24″ × 32″","24″ × 36″","28″ × 40″"],79],
  [28574834,"les-arenes-de-saintes-framed-poster-sketch-of-roman-amphitheatre","les-arenes-de-saintes","Framed Poster","framed-poster",4,5,"90.23","90.23",["16″ × 16″","24″ × 24″","30″ × 30″"],77],
  [28553633,"architectural-watercolor-poster-textured-matte-roman-arch-of-germanicus-saintes-france-print","arch-of-germanicus-study-sheet","Watercolour Paper Print","watercolour-paper-print",11,12,"25.02","25.02",["8″ × 8″","10″ × 10″","12″ × 12″","16″ × 16″","18″ × 18″","20″ × 20″","23″ × 23″","24″ × 24″"],76],
  [28553601,"architectural-arch-framed-poster-vintage-roman-arch-of-germanicus-saintes-france-watercolor-print","arch-of-germanicus-study-sheet","Framed Poster","framed-poster",4,5,"90.23","183.21",["16″ × 16″","24″ × 24″","30″ × 30″"],75],
  [28553543,"roman-arch-of-germanicus-saintes-france-textured-watercolor-matte-poster","arch-of-germanicus","Watercolour Paper Print","watercolour-paper-print",11,12,"23.94","90.94",["8″ × 11″","9″ × 12″","11″ × 16″","11″ × 17″","12″ × 16″","12″ × 18″","13″ × 19″","16″ × 24″","18″ × 24″","20″ × 28″","20″ × 30″","22″ × 30″","24″ × 36″","30″ × 40″","36″ × 48″","36″ × 54″"],74],
  [28553481,"roman-arch-of-germanicus-framed-poster-architectural-sketch-print","arch-of-germanicus","Framed Poster","framed-poster",4,5,"62.46","178.65",["8″ × 10″","8″ × 12″","9″ × 11″","11″ × 14″","11″ × 17″","12″ × 16″","12″ × 18″","16″ × 20″","16″ × 24″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","32″ × 48″"],73],
  [28553306,"framed-poster-antique-book-page-sketch-abbaye-aux-dames-church-of-saintes-france","abbaye-aux-dames-on-a-book-page","Framed Poster","framed-poster",4,5,"90.23","183.21",["16″ × 16″","24″ × 24″","30″ × 30″"],72],
  [28553259,"vintage-watercolor-architecture-print-poster-abbaye-aux-dames-saintes-france-textured-matte-wall-art","abbaye-aux-dames-on-a-book-page","Watercolour Paper Print","watercolour-paper-print",11,12,"25.02","52.73",["8″ × 8″","10″ × 10″","12″ × 12″","16″ × 16″","18″ × 18″","20″ × 20″","23″ × 23″","24″ × 24″"],71],
  [28553235,"framed-matte-canvas-print-vintage-abbaye-aux-dames-saintes-france-church-sketch-art","abbaye-aux-dames-courtyard","Framed Canvas","framed-canvas",9,7,"42.46","170.94",["6″ × 6″","8″ × 8″","10″ × 10″","12″ × 12″","14″ × 14″","16″ × 16″","20″ × 20″","24″ × 24″","30″ × 30″","32″ × 32″","36″ × 36″"],70],
  [28553155,"architectural-sketch-abbaye-aux-dames-saintes-france-fine-art-print-with-passepartout-frame","abbaye-aux-dames-steeple","Mounted Print","mounted-print",10,11,"29.99","29.99",["11″ × 14″","16″ × 20″"],67],
  [28541766,"abbaye-aux-dames-saintes-france-architectural-watercolor-poster-textured-matte-print-vintage-european-sketch","abbaye-aux-dames-courtyard","Watercolour Paper Print","watercolour-paper-print",11,12,"25.02","52.73",["8″ × 8″","10″ × 10″","12″ × 12″","16″ × 16″","18″ × 18″","20″ × 20″","23″ × 23″","24″ × 24″"],69],
  [28541573,"framed-poster-vintage-architectural-sketch-romanesque-abbaye-aux-dames-saintes","abbaye-aux-dames-courtyard","Framed Poster","framed-poster",4,5,"90.23","183.21",["16″ × 16″","24″ × 24″","30″ × 30″"],68],
  [28541448,"saintes-abbey-church-steeple-watercolor-matte-poster-textured-sketch-art","abbaye-aux-dames-steeple","Watercolour Paper Print","watercolour-paper-print",11,12,"23.94","145.06",["8″ × 11″","9″ × 12″","11″ × 16″","11″ × 17″","12″ × 18″","13″ × 19″","14″ × 23″","16″ × 24″","20″ × 28″","20″ × 30″","22″ × 30″","24″ × 36″","36″ × 48″","36″ × 54″"],66],
  [28541227,"saintes-abbaye-aux-dames-church-tower-framed-paper-poster","abbaye-aux-dames-steeple","Framed Poster","framed-poster",3,3,"59.33","321.85",["6″ × 8″","11″ × 14″","12″ × 18″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],65],
  [27856652,"parc-guell-barcelona-framed-paper-poster-gaudi-park-gardi-art-print","parc-guell-colonnade","Framed Poster","framed-poster",3,3,"59.33","321.85",["8″ × 6″","10″ × 8″","14″ × 11″","18″ × 12″","20″ × 16″","24″ × 18″","30″ × 20″","32″ × 24″","36″ × 24″","40″ × 28″"],64],
  [27856562,"parc-guell-gaudi-barcelona-matte-canvas-framed-print","parc-guell-colonnade","Framed Canvas","framed-canvas",9,7,"46.85","122.10",["10″ × 8″","12″ × 9″","14″ × 11″","16″ × 12″","18″ × 12″","20″ × 16″","24″ × 16″","24″ × 18″","24″ × 20″","30″ × 20″","30″ × 24″","32″ × 24″","36″ × 24″","40″ × 30″"],63],
  [27853927,"casa-batllo-rooftop-fine-art-print-gaudi-barcelona-passepartout-frame","casa-batllo-rooftop","Mounted Print","mounted-print",10,11,"29.99","29.99",["11″ × 14″","16″ × 20″"],62],
  [27853908,"casa-batllo-rooftop-barcelona-framed-art-print-vintage-architectural-ink-sketch-on-kraft-paper","casa-batllo-rooftop","Framed Poster","framed-poster",3,3,"66.78","198.65",["8″ × 10″","11″ × 14″","12″ × 18″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],61],
  [27853897,"gaudi-casa-batllo-rooftop-matte-canvas-print-framed-multicolor-wall-art","casa-batllo-rooftop","Framed Canvas","framed-canvas",9,7,"46.85","354.40",["8″ × 10″","9″ × 12″","11″ × 14″","12″ × 16″","12″ × 18″","16″ × 24″","20″ × 24″","20″ × 30″","24″ × 36″","32″ × 48″","40″ × 60″"],60],
  [27840272,"gaudis-tower-casa-batllo-barcelona-tower-fine-art-print-with-passepartout-vintage-sketch-wall-art","gaudi-tower-casa-batllo","Mounted Print","mounted-print",10,11,"29.99","29.99",["11″ × 14″","16″ × 20″"],59],
  [27840241,"gaudi-tower-barcelona-framed-architectural-sketch-poster-vintage-tower-art-print","gaudi-tower-casa-batllo","Framed Poster","framed-poster",3,3,"70.63","203.48",["8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","24″ × 32″","28″ × 40″"],58],
  [27840202,"barcelona-gaudi-tower-matte-canvas-print-framed","gaudi-tower-casa-batllo","Framed Canvas","framed-canvas",9,7,"46.85","182.50",["8″ × 10″","9″ × 12″","11″ × 14″","12″ × 16″","12″ × 18″","16″ × 20″","16″ × 24″","18″ × 24″","20″ × 24″","20″ × 30″","24″ × 30″","24″ × 32″","24″ × 36″","30″ × 40″","32″ × 48″","40″ × 60″"],57],
  [27838197,"architectural-sketch-fine-art-print-with-passepartout-vintage-gaudi-inspired-wall-art","casa-batllo-facade","Mounted Print","mounted-print",10,11,"29.99","29.99",["11″ × 14″","16″ × 20″"],56],
  [27838133,"framed-poster-casa-batllo-gaudi-barcelona-vintage-architectural-sketch-print","casa-batllo-facade","Framed Poster","framed-poster",3,3,"56.09","192.38",["6″ × 8″","8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","24″ × 32″","28″ × 40″"],55],
  [27838051,"architectural-sketch-framed-canvas-print-vintage-casa-batllo-gaudi-inspired-wall-art","casa-batllo-facade","Framed Canvas","framed-canvas",9,7,"46.85","182.50",["8″ × 10″","9″ × 12″","11″ × 14″","12″ × 16″","16″ × 20″","18″ × 24″","20″ × 24″","24″ × 30″","24″ × 32″","30″ × 40″","32″ × 48″","40″ × 60″"],54],
  [27834899,"abbaye-aux-dames-architectural-sketch-matte-canvas-framed","abbaye-aux-dames-bell-tower","Framed Canvas","framed-canvas",9,7,"46.85","182.50",["8″ × 10″","9″ × 12″","11″ × 14″","12″ × 16″","16″ × 20″","16″ × 24″","18″ × 24″","20″ × 24″","24″ × 30″","24″ × 32″","30″ × 40″","32″ × 48″","40″ × 60″"],51],
  [27834691,"tourette-abbaye-aux-dames-architectural-sketch-fine-art-print-passepartout-frame","tourelle-abbaye-aux-dames","Mounted Print","mounted-print",10,11,"29.99","29.99",["11″ × 14″","16″ × 20″"],53],
  [27834647,"framed-poster-architectural-sketch-tourette-abbaye-aux-dames-saintes-france","tourelle-abbaye-aux-dames","Framed Poster","framed-poster",0,10,"67.84","134.45",["11″ × 14″","12″ × 16″","16″ × 20″","20″ × 30″"],52],
  [27834540,"architectural-sketch-print-abbaye-aux-dames-saintes-france-fine-art-print-with-passepartout","abbaye-aux-dames-bell-tower","Mounted Print","mounted-print",10,11,"29.99","29.99",["11″ × 14″","16″ × 20″"],50],
  [27834500,"framed-paper-poster-abbaye-aux-dames-saintes-france-fine-art-sketch","abbaye-aux-dames-bell-tower","Framed Poster","framed-poster",3,3,"66.78","192.38",["8″ × 10″","11″ × 14″","12″ × 18″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],49],
  [26017570,"guggenheim-bilbao-architectural-sketch-poster-framed-vertical-art-print","guggenheim-bilbao-collage","Framed Poster, Choice of Frame","framed-poster-choice-of-frame",0,10,"71.75","71.75",["11″ × 14″","12″ × 16″","16″ × 20″"],32],
  [25781286,"framed-poster-basilica-de-san-juan-sketch-spain-architecture","basilica-de-san-juan-de-banos","Framed Poster","framed-poster",4,5,"54.93","157.25",["8″ × 10″","8″ × 12″","9″ × 11″","11″ × 14″","11″ × 17″","12″ × 16″","12″ × 18″","16″ × 20″","16″ × 24″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","32″ × 48″"],48],
  [25047637,"art-prints-fuerteventura-canary-island-coastal-collage","fuerteventura-canary-island-coastal-collage","Mounted Print","mounted-print",10,11,"17.62","23.47",["11″ × 14″","16″ × 20″"],47],
  [25047636,"fine-art-prints-fuerteventura-collage","fuerteventura-collage","Mounted Print","mounted-print",10,11,"17.62","17.62",["11″ × 14″","16″ × 20″"],46],
  [25047635,"fuerteventuratropical-cityscape-fine-art-print-with-passepartout-frame","fuerteventura-tropical-cityscape","Mounted Print","mounted-print",10,11,"17.62","17.62",["11″ × 14″","16″ × 20″"],45],
  [25047634,"fuerteventura-canaries-sunset-coast-fine-art-print-with-passepartout-frame","fuerteventura-sunset-coast","Mounted Print","mounted-print",10,11,"17.62","17.62",["11″ × 14″","16″ × 20″"],44],
  [25047633,"fuerteventura-canary-coastal-collage-fine-art-print-with-passepartout-frame","fuerteventura-coastal-collage","Mounted Print","mounted-print",10,11,"17.62","17.62",["11″ × 14″","16″ × 20″"],43],
  [25047632,"fuerteventura-collage-fine-art-print-with-passepartout-red-coastal-collage","fuerteventura-red-coastal-collage","Mounted Print","mounted-print",10,11,"17.62","17.62",["11″ × 14″","16″ × 20″"],42],
  [25047630,"fuerteventura-canary-coastal-sunset-framed-poster-vintage-beachscape","fuerteventura-coastal-sunset","Framed Poster","framed-poster",4,5,"82.09","166.60",["16″ × 16″","24″ × 24″","30″ × 30″"],41],
  [24134409,"poster-prints-urbanscape-architectural-collage","urbanscape","Framed Poster","framed-poster",3,4,"104.76","334.72",["12″ × 18″","20″ × 30″","24″ × 36″","28″ × 40″"],40],
  [24134383,"poster-print-urban-illusions","urban-illusions","Framed Poster","framed-poster",3,4,"104.76","334.72",["12″ × 18″","20″ × 30″","24″ × 36″","28″ × 40″"],5],
  [24134382,"poster-prints-urban-fragments-design","urban-fragments","Framed Poster","framed-poster",3,4,"104.76","334.72",["12″ × 18″","20″ × 30″","24″ × 36″","28″ × 40″"],5],
  [24134379,"framed-posters-urban-cityscape-fragments","urban-cityscape-fragments","Framed Poster","framed-poster",3,4,"104.76","110.88",["12″ × 18″","20″ × 30″","24″ × 36″","28″ × 40″"],39],
  [24104191,"framed-paper-posters-architectural-urban-perspective-collage","architectural-urban-perspective","Framed Poster","framed-poster",3,4,"104.76","334.72",["12″ × 18″","20″ × 30″","24″ × 36″","28″ × 40″"],38],
  [24104190,"framed-posters-architectural-urban-collage-wall-art-print","architectural-urban-collage","Framed Poster","framed-poster",3,4,"104.76","334.72",["12″ × 18″","20″ × 30″","24″ × 36″","28″ × 40″"],37],
  [24104189,"fragments-of-a-vanishing-grid-geometric-framed-paper-poster","fragments-of-a-vanishing-grid-ii","Framed Poster","framed-poster",3,4,"104.76","334.72",["12″ × 18″","20″ × 30″","24″ × 36″","28″ × 40″"],36],
  [24104188,"art-posters-urban-decay-collection","urban-decay","Framed Poster","framed-poster",3,4,"104.76","334.72",["12″ × 18″","20″ × 30″","24″ × 36″","28″ × 40″"],18],
  [24104187,"framed-posters-parc-de-la-villette-sketch-collage-drawing-print","parc-de-la-villette-red","Framed Poster","framed-poster",4,5,"63.75","238.05",["8″ × 12″","11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″","32″ × 48″"],34],
  [24104186,"framed-posters-parc-de-la-villette-paris-france-collage-sketch","parc-de-la-villette-blue","Framed Poster","framed-poster",4,5,"63.75","102.29",["8″ × 12″","11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″","32″ × 48″"],33],
  [24104185,"urban-collage-posters-frangments-of-a-vanishing-grid","fragments-of-a-vanishing-grid","Framed Poster","framed-poster",3,4,"104.76","334.72",["12″ × 18″","20″ × 30″","24″ × 36″","28″ × 40″"],35],
  [24104184,"canvas-art-print-guggenheim-museum-bilbao-architectural-collage","guggenheim-bilbao-collage","Framed Canvas","framed-canvas",9,7,"77.44","336.71",["12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″","32″ × 48″","40″ × 60″"],31],
  [24104183,"architectural-posters-guggenheim-museum-bilbao-collage","guggenheim-bilbao-collage","Framed Poster","framed-poster",4,5,"64.42","238.05",["11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″","32″ × 48″"],30],
  [24104181,"architectural-collage-framed-poster-echoes-from-the-past","echoes-from-the-past","Framed Poster","framed-poster",4,5,"68.18","238.05",["12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″","32″ × 48″"],29],
  [24104180,"canvas-wall-art-architectural-collage-echoes-from-the-past","echoes-from-the-past","Framed Canvas","framed-canvas",9,7,"77.44","150.78",["12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″","30″ × 40″","32″ × 48″","40″ × 60″"],28],
  [22463125,"monochrome-leaf-framed-poster-whispers-beneath-the-ash-print","whispers-beneath-the-ash-landscape","Framed Poster","framed-poster",4,5,"45.77","69.98",["10″ × 8″","11″ × 9″","12″ × 8″","14″ × 11″","16″ × 12″","17″ × 11″","18″ × 12″","20″ × 16″","24″ × 16″","24″ × 18″","30″ × 20″","32″ × 24″","36″ × 24″","40″ × 26″","48″ × 32″"],27],
  [22463039,"whispers-beneath-the-ash-framed-poster-minimalist-wall-art-home-decor-nature-print-mindfulness-gift","whispers-beneath-the-ash","Framed Poster","framed-poster",4,5,"76.67","76.67",["16″ × 16″","24″ × 24″","30″ × 30″"],25],
  [22375521,"serene-stone-design-coffee-mug-perfect-gift-for-mindfulness-lovers-home-decor-zen-present-relaxation-meditation","whispers-beneath-the-ash","Mug","mug",8,9,"10.15","13.44",["11oz","15oz"],26],
  [21342766,"framed-poster-medieval-door-at-the-louvre-museum-paris-france","medieval-door-louvre-violet","Framed Poster","framed-poster",4,5,"61.85","231.00",["8″ × 12″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″","32″ × 48″"],10],
  [21146570,"coastal-shell-framed-posters-beach-house-decor-nautical-art-prints-wall-art-for-sea-lovers-shell-wall-decor-ocean-theme-decoration","seashell-and-palms","Framed Poster","framed-poster",4,5,"77.11","156.42",["16″ × 16″","24″ × 24″","30″ × 30″"],24],
  [21145671,"coastal-shells-framed-poster-nautical-home-decor-beach-aesthetic-wall-art-sea-shell-artwork-ocean-inspired-decor","coastal-shells-still-life","Framed Poster","framed-poster",4,5,"77.11","156.42",["16″ × 16″","24″ × 24″","30″ × 30″"],23],
  [21145464,"seashell-framed-posters-coastal-wall-art-beach-decor-nautical-home-decor-ocean-print-gift-for-sea-lovers","seashell-gathering","Framed Poster","framed-poster",4,5,"77.11","156.42",["16″ × 16″","24″ × 24″","30″ × 30″"],22],
  [21133007,"seashell-framed-poster-art-coastal-decor-beach-house-wall-art-nature-print-nautical-home-decor","seashells-by-the-tide","Framed Poster","framed-poster",4,5,"77.11","156.42",["16″ × 16″","24″ × 24″","30″ × 30″"],21],
  [21132893,"coastal-shells-framed-poster-nautical-wall-art-beach-decor-ocean-lover-gift-home-decoration","coastal-shells-red-conch","Framed Poster","framed-poster",4,5,"70.68","70.68",["16″ × 16″","24″ × 24″","30″ × 30″"],20],
  [18027706,"coastal-vibe-framed-poster-art-fuerteventura-wall-decor","coastal-vibe-fuerteventura","Framed Poster","framed-poster",4,5,"48.85","90.98",["8″ × 10″","8″ × 12″","9″ × 11″","11″ × 14″","12″ × 16″","12″ × 18″","16″ × 20″","16″ × 24″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","32″ × 48″"],19],
  [17848905,"bahamas-seashells-arctic-fleece-blanket","abaco-bahamas-seashells","Fleece Blanket","fleece-blanket",5,6,"17.86","49.11",["30″ × 40″","50″ × 60″","60″ × 80″"],9],
  [17848904,"medieval-gates-cernon-france-arctic-fleece-blanket","medieval-gate-sainte-eulalie-de-cernon","Fleece Blanket","fleece-blanket",5,6,"17.86","49.11",["30″ × 40″","50″ × 60″","60″ × 80″"],9],
  [17848903,"driftwood-black-flames","driftwood-black-flames","Framed Poster","framed-poster",7,8,"51.81","63.97",["14″ × 11″","16″ × 12″","20″ × 16″","24″ × 16″","30″ × 20″","16″ × 16″"],12],
  [17848902,"dancing-in-the-pantheon-paris-arctic-fleece-blanket","dancing-jazz-in-the-pantheon","Fleece Blanket","fleece-blanket",5,6,"17.86","49.11",["30″ × 40″","50″ × 60″","60″ × 80″"],9],
  [17848901,"art-print-deconstruction-in-decaying-buildings-c","deconstruction-in-decaying-buildings-c","Framed Poster","framed-poster",3,4,"42.77","231.99",["6″ × 8″","8″ × 10″","11″ × 14″","12″ × 18″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],18],
  [17848900,"paper-posters-deconstruction-in-decaying-buildings-a","deconstruction-in-decaying-buildings-a","Framed Poster","framed-poster",3,4,"42.77","231.99",["6″ × 8″","8″ × 10″","11″ × 14″","12″ × 18″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],17],
  [17848899,"white-jazz-dancing","white-jazz","Framed Poster","framed-poster",7,8,"51.81","63.97",["14″ × 11″","16″ × 12″","20″ × 16″","24″ × 16″","30″ × 20″","16″ × 16″"],12],
  [17848898,"bahamas-beach-vibes","bahamas-style-beach-house","Framed Poster","framed-poster",7,8,"51.81","63.97",["14″ × 11″","16″ × 12″","20″ × 16″","24″ × 16″","30″ × 20″","16″ × 16″"],12],
  [17848897,"poster-print-long-island-bahamas-beach-sketch-drawing","coconut-tree-beach-bahamas","Framed Poster","framed-poster",7,8,"51.81","63.97",["14″ × 11″","16″ × 12″","20″ × 16″","24″ × 16″","30″ × 20″","16″ × 16″"],15],
  [17848895,"black-jazz-dancing","black-jazz","Framed Poster, Choice of Frame","framed-poster-choice-of-frame",7,8,"51.81","63.97",["14″ × 11″","16″ × 12″","20″ × 16″","24″ × 16″","30″ × 20″","16″ × 16″"],12],
  [17848891,"driftwood-white-flames","driftwood-white-flames","Framed Poster","framed-poster",7,8,"51.81","63.97",["14″ × 11″","16″ × 12″","20″ × 16″","24″ × 16″","30″ × 20″","16″ × 16″"],12],
  [17848886,"framed-poster","casuarina-branch-bahamas","Framed Poster","framed-poster",7,8,"51.81","63.97",["14″ × 11″","16″ × 12″","20″ × 16″","24″ × 16″","30″ × 20″","16″ × 16″"],12],
  [17848865,"canvas-print-photo-sketch-driftwood-dancing-in-long-island-bahamas","driftwood-dancing-long-island","Canvas","canvas",2,2,"21.00","36.30",["12″ × 9″","14″ × 11″","16″ × 12″","18″ × 12″","20″ × 10″","20″ × 16″","24″ × 16″","24″ × 18″","24″ × 20″","30″ × 15″","30″ × 20″","30″ × 24″","32″ × 24″","36″ × 12″","36″ × 24″","40″ × 20″","40″ × 30″","48″ × 16″","48″ × 24″","48″ × 32″","48″ × 36″","60″ × 20″","60″ × 30″","60″ × 40″"],14],
  [17848864,"dancing-jazz-in-the-pantheon-paris-framed-poster-multi-color","dancing-jazz-in-the-pantheon","Framed Poster","framed-poster",4,5,"52.37","74.37",["12″ × 16″","18″ × 24″"],8],
  [17848863,"art-print-deconstruction-in-decaying-buildings","deconstruction-in-decaying-buildings","Framed Poster","framed-poster",3,4,"42.77","231.99",["6″ × 8″","8″ × 10″","11″ × 14″","12″ × 18″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],5],
  [17848862,"canvas-print-architectural-sketch-of-chateau-blois-staircase-loire-valley-france","chateau-de-blois-staircase","Canvas","canvas",2,2,"21.00","42.61",["9″ × 12″","12″ × 16″","12″ × 18″","16″ × 24″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","30″ × 40″","36″ × 48″","40″ × 60″"],2],
  [17848861,"canvas-wall-art-photo-sketch-drawing-of-driftwood-on-long-island-beach-bahamas","driftwood-on-long-island-beach","Canvas","canvas",2,2,"21.00","21.00",["10″ × 8″","12″ × 9″","14″ × 11″","16″ × 12″","18″ × 12″","20″ × 10″","20″ × 16″","24″ × 16″","24″ × 18″","24″ × 20″","30″ × 15″","30″ × 20″","30″ × 24″","32″ × 24″","36″ × 12″","36″ × 24″","40″ × 20″","40″ × 30″","48″ × 16″","48″ × 24″","48″ × 32″","48″ × 36″","60″ × 20″","60″ × 30″","60″ × 40″"],13],
  [17848860,"poster-print-dancing-coconut-trees","coconut-branches-dancing-bahamas","Framed Poster","framed-poster",7,8,"51.81","51.81",["14″ × 11″","16″ × 12″","20″ × 16″","24″ × 16″","30″ × 20″","16″ × 16″"],16],
  [17848859,"kissing-casuarina-trees-bahamas","casuarina-trees-kissing-bahamas","Framed Poster","framed-poster",7,8,"51.81","51.81",["14″ × 11″","16″ × 12″","20″ × 16″","24″ × 16″","30″ × 20″","16″ × 16″"],16],
  [17848858,"canvas-print-corinthian-column-sketch-museum-carnavalet-paris","carnavalet-column-capital-night","Canvas","canvas",2,2,"21.00","36.30",["9″ × 12″","10″ × 20″","11″ × 14″","12″ × 16″","12″ × 18″","12″ × 36″","15″ × 30″","16″ × 20″","16″ × 24″","16″ × 48″","18″ × 24″","20″ × 24″","20″ × 30″","20″ × 40″","20″ × 60″","24″ × 30″","24″ × 32″","24″ × 36″","24″ × 48″","30″ × 40″","30″ × 60″","32″ × 48″","36″ × 48″","40″ × 60″"],3],
  [17848857,"lochabar-beach-long-island-bahamas","lochabar-beach-bahamas","Framed Poster","framed-poster",7,8,"51.81","63.97",["14″ × 11″","16″ × 12″","20″ × 16″","24″ × 16″","30″ × 20″","16″ × 16″"],16],
  [17848854,"canvas-art","dancing-jazz-in-the-pantheon","Canvas","canvas",2,2,"21.00","42.61",["9″ × 12″","10″ × 20″","11″ × 14″","12″ × 16″","12″ × 18″","16″ × 20″","16″ × 24″","18″ × 24″","20″ × 24″","20″ × 30″","24″ × 30″","24″ × 32″","24″ × 36″","30″ × 40″","32″ × 48″","36″ × 48″","40″ × 60″"],7],
  [13958522,"san-salvador-seashells-bahamas-arctic-fleece-blanket","san-salvador-seashells-bahamas","Fleece Blanket","fleece-blanket",5,6,"17.86","49.11",["30″ × 40″","50″ × 60″","60″ × 80″"],9],
  [11926303,"eleuthera-bahamas-seashells-vertical-and-horizontal-matte-posters","eleuthera-bahamas-seashells","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11926302,"casuarina-trees-kissing-bahamas-horizontal-matte-posters","casuarina-trees-kissing-bahamas","Matte Poster","matte-poster",1,1,"11.04","52.46",["11″ × 9″","14″ × 11″","16″ × 12″","17″ × 11″","18″ × 12″","20″ × 16″","24″ × 16″","24″ × 18″","30″ × 20″","36″ × 24″"],1],
  [11926299,"lochabar-beach-bahamas-horizontal-matte-posters","lochabar-beach-bahamas","Matte Poster","matte-poster",1,1,"11.04","52.46",["11″ × 9″","14″ × 11″","16″ × 12″","17″ × 11″","18″ × 12″","20″ × 16″","24″ × 16″","24″ × 18″","30″ × 20″","36″ × 24″"],1],
  [11926295,"coconut-branches-dancing-bahamas-vertical-and-horizontal-matte-posters","coconut-branches-dancing-bahamas","Matte Poster","matte-poster",1,1,"11.04","52.46",["11″ × 9″","14″ × 11″","16″ × 12″","17″ × 11″","18″ × 12″","20″ × 16″","24″ × 16″","24″ × 18″","30″ × 20″","36″ × 24″"],1],
  [11926294,"coconut-tree-beach-bahamas-horizontal-matte-posters","coconut-tree-beach-bahamas","Matte Poster","matte-poster",1,1,"11.04","11.04",["11″ × 9″","14″ × 11″","16″ × 12″","17″ × 11″","18″ × 12″","20″ × 16″","24″ × 16″","24″ × 18″","30″ × 20″","36″ × 24″"],1],
  [11926293,"bahamas-style-horizontal-matte-posters","bahamas-style-beach-house","Matte Poster","matte-poster",1,1,"11.04","52.46",["11″ × 9″","14″ × 11″","16″ × 12″","17″ × 11″","18″ × 12″","20″ × 16″","24″ × 16″","24″ × 18″","30″ × 20″"],1],
  [11926291,"exuma-bahamas-seashells-vertical-and-horizontal-matte-posters","exuma-bahamas-seashells","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11926290,"misty-beach-bahamas-vertical-and-horizontal-matte-posters","misty-beach-bahamas","Matte Poster","matte-poster",1,1,"11.04","52.46",["11″ × 9″","14″ × 11″","16″ × 12″","17″ × 11″","18″ × 12″","20″ × 16″","24″ × 16″","24″ × 18″","30″ × 20″","36″ × 24″","11″ × 17″"],1],
  [11926288,"long-island-bahamas-seashells-vertical-and-horizontal-matte-posters","long-island-bahamas-seashells","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11926286,"nassau-bahamas-seashells-vertical-and-horizontal-matte-posters","nassau-bahamas-seashells","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11926285,"casuarina-branch-bahamas-vertical-and-horizontal-matte-posters","casuarina-branch-bahamas","Matte Poster","matte-poster",1,1,"11.04","11.04",["11″ × 9″","14″ × 11″","16″ × 12″","20″ × 16″","24″ × 18″"],1],
  [11926284,"abaco-bahamas-seashells-vertical-and-horizontal-matte-posters","abaco-bahamas-seashells","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11924724,"place-de-vosges-paris-france-vertical-and-horizontal-matte-posters","place-des-vosges-night","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 14″","11″ × 17″","12″ × 16″","12″ × 18″","16″ × 24″","18″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11924723,"garden-muse-carvanalet-paris-france-vertical-and-horizontal-matte-posters","carnavalet-column-capital-night","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 14″","11″ × 17″","12″ × 16″","12″ × 18″","16″ × 20″","16″ × 24″","18″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11924722,"chateau-chambord-france-vertical-and-horizontal-matte-posters","chateau-de-chambord","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11924721,"dancing-in-the-pantheon-paris-france-vertical-and-horizontal-matte-posters","dancing-jazz-in-the-pantheon","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 14″","11″ × 17″","12″ × 16″","12″ × 18″","16″ × 20″","16″ × 24″","18″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11924720,"conques-france-vertical-and-horizontal-matte-posters","conques-gateway","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11924719,"chateau-blois-france-vertical-and-horizontal-matte-posters","chateau-de-blois-staircase","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11924718,"muse-carvanalate-gardens-parsi-france-vertical-and-horizontal-matte-posters","carnavalet-column-capital","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 14″","11″ × 17″","12″ × 16″","12″ × 18″","16″ × 20″","16″ × 24″","18″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11924717,"saintes-france-vertical-and-horizontal-matte-posters","stepped-lane-saintes","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11924714,"notre-dame-de-paris-vertical-and-horizontal-matte-posters","notre-dame-de-paris-nave","Matte Poster","matte-poster",1,1,"15.51","52.46",["11″ × 17″","12″ × 18″","16″ × 24″","20″ × 30″","24″ × 36″"],1],
  [11924611,"30000ft-on-a-balcony","30000ft-on-a-balcony","Framed Poster","framed-poster",0,0,"49.49","98.00",["11″ × 14″","12″ × 16″","16″ × 24″","20″ × 30″"],0],
  [11924604,"dreamers-window-framed-paper-poster","dreamers-window","Framed Poster","framed-poster",3,3,"50.91","231.99",["8″ × 10″","11″ × 14″","12″ × 18″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [11924579,"the-philosophers-window-framed-paper-poster","the-philosophers-window","Framed Poster","framed-poster",3,3,"50.91","231.99",["8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [11924577,"the-flaneurs-window-framed-paper-poster","the-flaneurs-window","Framed Poster","framed-poster",3,3,"50.91","231.99",["8″ × 10″","11″ × 14″","16″ × 20″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [11924568,"black-jazz-framed-vertical-poster","black-jazz","Framed Poster","framed-poster",7,0,"61.11","61.11",["16″ × 16″"],0],
  [7457833,"parroquia-de-san-gines-text-lanzarote-canary-islands-matte-canvas-black-frame","parroquia-de-san-gines-on-text","Framed Canvas","framed-canvas",6,7,"38.01","132.19",["9″ × 12″","11″ × 14″","16″ × 20″","18″ × 24″","24″ × 32″","30″ × 40″"],11],
  [7457779,"parroquia-de-san-gines-lanzarote-canary-islands-matte-canvas-black-frame","parroquia-de-san-gines-lanzarote","Framed Canvas","framed-canvas",6,7,"38.01","132.19",["9″ × 12″","11″ × 14″","12″ × 16″","16″ × 20″","18″ × 24″","24″ × 32″","30″ × 40″"],11],
  [7444545,"mirador-salinas-de-janubio-no5-lanzarote-canary-island-framed-paper-poster","mirador-salinas-de-janubio-no-5","Framed Poster","framed-poster",3,3,"54.09","231.99",["11″ × 14″","16″ × 20″","18″ × 24″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [7444242,"mirador-salinas-de-janubio-no3-lanzarote-canary-islands-framed-paper-posters","mirador-salinas-de-janubio-no-3","Framed Poster","framed-poster",3,3,"49.51","231.99",["8″ × 6″","11″ × 14″","16″ × 20″","18″ × 24″","24″ × 32″","28″ × 40″"],4],
  [7435378,"mirador-salinas-de-janubio-lanzarote-canary-islands-framed-paper-posters","mirador-salinas-de-janubio","Framed Poster","framed-poster",3,3,"54.09","231.99",["11″ × 14″","12″ × 18″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [7435228,"arrieta-wind-toy-no2-lanzarote-canary-islands-framed-paper-poster","arrieta-wind-toy-no-2-lanzarote","Framed Poster","framed-poster",3,3,"54.09","231.99",["11″ × 14″","12″ × 18″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [7435159,"arrieta-wind-toy-lanzarote-canary-islands-framed-paper-poster","arrieta-wind-toy-lanzarote","Framed Poster","framed-poster",3,3,"54.09","231.99",["11″ × 14″","16″ × 20″","18″ × 24″","24″ × 32″","28″ × 40″"],4],
  [7301480,"conques-france-framed-paper-poster","conques-gateway","Framed Poster","framed-poster",3,3,"54.09","231.99",["11″ × 14″","12″ × 18″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [7301422,"chapelle-de-st-roch-conques-france-framed-paper-poster","chapelle-saint-roch-conques-tower","Framed Poster","framed-poster",3,3,"54.09","231.99",["11″ × 14″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 36″","28″ × 40″"],4],
  [7301306,"chapelle-de-st-roch-conques-france-framed-paper-poster","chapelle-saint-roch-conques-lane","Framed Poster","framed-poster",3,3,"72.61","231.99",["12″ × 18″","20″ × 30″","24″ × 36″","28″ × 40″"],4],
  [7301021,"medieval-door-louvre-paris-france-framed-paper-posters","medieval-door-louvre","Framed Poster","framed-poster",3,3,"50.91","231.99",["8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [7300882,"saint-eulalie-france-framed-paper-poster","medieval-gate-sainte-eulalie-de-cernon","Framed Poster","framed-poster",3,3,"50.91","231.99",["8″ × 10″","16″ × 20″","18″ × 24″","28″ × 40″"],4],
  [7207119,"cathedrale-notre-dame-de-paris-framed-paper-poster","notre-dame-de-paris-nave","Framed Poster","framed-poster",3,3,"50.91","195.04",["8″ × 10″","11″ × 14″","12″ × 18″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″"],4],
  [7176852,"dancing-in-the-pantheon-paris-france-framed-paper-poster","dancing-in-the-pantheon","Framed Poster","framed-poster",3,3,"50.91","231.99",["8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [7176624,"vignettes-narbonne-to-barcelona-framed-paper-poster","vignettes-narbonne-to-barcelona","Framed Poster","framed-poster",3,3,"50.91","231.99",["8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [7176217,"framed-posters-versailles-gardens-architectural-sketch-vignettes","versailles-gardens-vignettes","Framed Poster","framed-poster",3,4,"50.91","231.99",["8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],6],
  [7175803,"place-vendome-paris-france-framed-paper-poster","place-vendome-paris","Framed Poster","framed-poster",3,3,"50.91","146.67",["8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [7172770,"pantheon-paris-france-framed-paper-poster","pantheon-dome-paris","Framed Poster","framed-poster",3,3,"50.91","195.04",["8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″"],4],
  [7172636,"framed-poster-paris-place-de-voges-sketch","place-des-vosges-paris","Framed Poster","framed-poster",3,4,"50.91","151.46",["8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″"],5],
  [7172569,"palais-royal-france-framed-paper-poster","palais-royal-paris","Framed Poster","framed-poster",3,3,"50.91","151.46",["8″ × 10″","11″ × 14″","16″ × 20″","18″ × 24″","20″ × 30″","24″ × 32″","24″ × 36″","28″ × 40″"],4],
  [7171253,"carnavalet-gardens-france-framed-vertical-poster","carnavalet-column-capital","Framed Poster","framed-poster",0,0,"49.49","98.00",["11″ × 14″","12″ × 16″","16″ × 20″","16″ × 24″","20″ × 30″"],0],
  [7171142,"chateau-blois-france-framed-vertical-poster","chateau-de-blois-staircase","Framed Poster","framed-poster",0,0,"49.49","65.86",["11″ × 14″","12″ × 16″","16″ × 20″","16″ × 24″","20″ × 30″"],0],
];

type Kind = "framed" | "canvas" | "mounted" | "poster" | "blanket" | "mug";

const ARTIST = "Gerald Allen Knowles";

const kindOf = (format: string): Kind =>
  /blanket/i.test(format)
    ? "blanket"
    : /mug/i.test(format)
      ? "mug"
      : /canvas/i.test(format)
        ? "canvas"
        : /passepartout/i.test(format)
          ? "mounted"
          : /^Framed/.test(format)
            ? "framed"
            : "poster";

const ALT_LEAD: Record<Kind, string> = {
  framed: "Framed art print of",
  canvas: "Canvas print of",
  mounted: "Mounted fine art print of",
  poster: "Art print of",
  blanket: "Fleece blanket printed with",
  mug: "Coffee mug printed with",
};

const KIND_KEYWORD: Record<Kind, string> = {
  framed: "framed wall art",
  canvas: "canvas wall art",
  mounted: "mounted fine art print",
  poster: "poster print",
  blanket: "art throw blanket",
  mug: "art coffee mug",
};

const HANGING: Record<Kind, string> = {
  framed:
    "Arrives framed, so it can go straight onto a hallway, study or living-room wall. The smaller sizes suit a shelf or a gallery wall; the larger ones can hold a wall on their own.",
  canvas:
    "A canvas has no glass, so it stays readable opposite a window. Hang the larger sizes above a sofa or bed, the smaller ones in a hallway or reading corner.",
  mounted:
    "The mount is ready for a standard frame of your choice, which makes it an easy gift. It suits a desk wall, a bedroom or a small group of mounted prints.",
  poster:
    "Sent unframed, so you choose the frame. The smaller sizes work on a gallery wall; the larger ones can anchor a living room or office.",
  blanket: "Made for a sofa, a reading chair or the end of a bed rather than a wall.",
  mug: "For a desk, a kitchen shelf or a small gift for someone who likes quiet mornings.",
};

/** One sentence of context shared by every artwork in a series. */
const SERIES: Record<string, { note: string; keyword: string }> = {
  france: {
    note: "It belongs to a group of French sketchbook pieces — Paris squares and museums, Loire châteaux and villages of the south — many of them drawn straight onto pages of old French books.",
    keyword: "French architecture sketch",
  },
  saintes: {
    note: "It is one of a group of Saintes drawings — the abbey, the Roman arch, the amphitheatre and the town’s great churches — each drawn more than once on different papers and washes.",
    keyword: "Saintes France art print",
  },
  lanzarote: {
    note: "It comes from a set of Lanzarote sketches of wind sculptures, salt-pan windmills and a whitewashed church, drawn on printed pages and torn paper.",
    keyword: "Lanzarote art print",
  },
  driftwood: {
    note: "It is part of a small series on driftwood found on Long Island in the Bahamas, isolated against plain black or white so the wood reads like a drawn line.",
    keyword: "driftwood wall art",
  },
  windows: {
    note: "It belongs to a group of abstract studio pieces built from layers of paint, paper and line rather than from a single place.",
    keyword: "abstract wall art",
  },
  shells: {
    note: "It is one of a series of seashell studies named after islands of the Bahamas.",
    keyword: "Bahamas seashell art",
  },
  beach: {
    note: "It comes from a series of black-line beach sketches from Long Island in the Bahamas: palms, casuarina trees and quiet water.",
    keyword: "Bahamas beach wall art",
  },
  decon: {
    note: "It is part of a black-and-white series about buildings coming apart, and the shapes that are left behind.",
    keyword: "black and white abstract art",
  },
  fuerte: {
    note: "It belongs to a group of Fuerteventura collages that rebuild the island’s coast, palms and villages from blocks of flat colour.",
    keyword: "Fuerteventura wall art",
  },
  shellart: {
    note: "It is one of a set of coloured seashell still lifes set against the shoreline.",
    keyword: "seashell wall art",
  },
  stone: {
    note: "It is a quiet still life of a single leaf and two stones against a plain white ground.",
    keyword: "minimalist wall art",
  },
  collage: {
    note: "It is one of a group of architectural collages in which a drawn building is set against torn paper and blocks of colour.",
    keyword: "architectural collage print",
  },
  urban: {
    note: "It belongs to a series of imagined city fragments built from hard-edged planes, glass and shadow.",
    keyword: "geometric architecture art",
  },
  gaudi: {
    note: "It comes from a set of Barcelona drawings of Gaudí’s buildings, drawn in black ink on tan and kraft paper.",
    keyword: "Gaudí Barcelona art print",
  },
};

const NO_PLACE = new Set(["Studio series", "Coastal still life"]);

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const withArticle = (s: string) => `${/^[aeiou]/i.test(s) ? "an" : "a"} ${s}`;

function sizePhrase(sizes: string[]) {
  const area = (s: string) => (s.match(/[\d.]+/g) ?? []).slice(0, 2).reduce((n, x) => n * Number(x), 1);
  const sorted = [...sizes].sort((a, b) => area(a) - area(b));
  const first = sorted[0];
  const last = sorted.at(-1);
  if (!first || !last) return "";
  if (sizes.length === 1) return `, in one size: ${first}`;
  if (sizes.length === 2) return `, in two sizes: ${first} and ${last}`;
  return `, in ${sizes.length} sizes from ${first} to ${last}`;
}

const firstFitting = (max: number, options: string[]) => options.find((o) => o.length <= max) ?? options.at(-1) ?? "";

const slugOf = (row: Row) => `${row[2]}-${row[4]}`;

/** First listing of every other artwork in a series, used as companion pieces. */
function companions(key: string, series: string) {
  const keys = Object.keys(WORKS).filter((k) => WORKS[k]?.[6] === series);
  const at = keys.indexOf(key);
  const others = [...keys.slice(at + 1), ...keys.slice(0, at)].slice(0, 3);
  return others.flatMap((k) => {
    // Prefer a wall-art edition over a blanket or mug of the same design.
    const rows = ROWS.filter((r) => r[2] === k);
    const row = rows.find((r) => !/blanket|mug/i.test(FORMATS[r[5]] ?? "")) ?? rows[0];
    return row ? [slugOf(row)] : [];
  });
}

function expand(row: Row): Artwork {
  const [id, path, key, edition, , formatIndex, materialIndex, price, listingPrice, sizes, featureIndex] = row;
  const work = WORKS[key];
  if (!work) throw new Error(`Unknown artwork "${key}" for shop listing ${id}`);
  const [workTitle, subject, place, region, medium, collections, series] = work;
  const productFormat = FORMATS[formatIndex] ?? "";
  const printMaterial = MATERIALS[materialIndex] ?? "";
  const kind = kindOf(productFormat);
  const slug = slugOf(row);
  const shownAs = withArticle(productFormat.replace(/\s*\(.*\)$/, "").toLowerCase());
  const from = `$${price}`;
  const seriesInfo = SERIES[series];
  const editionText =
    kind === "blanket" || kind === "mug"
      ? `This edition is ${shownAs} in ${printMaterial.toLowerCase()}${sizePhrase(sizes)}. It is made to order and carries the artwork as a printed design.`
      : `This edition is ${shownAs}, printed on ${printMaterial.toLowerCase()}${sizePhrase(sizes)}. The artwork itself and the material it is printed on are separate things: what you receive is a made-to-order reproduction, not the original.`;

  return {
    slug,
    sku: `GAK-S-${id}`,
    title: `${workTitle} — ${edition}`,
    image: `/images/printify/${slug}.jpg`,
    alt: `${ALT_LEAD[kind]} ${subject}`,
    medium,
    place,
    year: region,
    description: `${cap(subject)}. Shown here as ${shownAs}.`,
    seoTitle: firstFitting(60, [
      `${workTitle} ${edition} | GAK Creations`,
      `${workTitle} ${edition}`,
      `${workTitle} | GAK Creations`,
      workTitle,
    ]),
    seoDescription: firstFitting(155, [
      `${cap(shownAs.replace(/^an? /, ""))} by ${ARTIST}: ${subject}. From ${from}.`,
      `${cap(subject)}. ${cap(shownAs.replace(/^an? /, ""))} from ${from}.`,
      `${workTitle} by ${ARTIST}. ${cap(shownAs.replace(/^an? /, ""))} from ${from}.`,
    ]),
    keywords: [
      `${workTitle} print`,
      ...(NO_PLACE.has(place) ? [] : [`${place} wall art`]),
      ...(seriesInfo ? [seriesInfo.keyword] : []),
      KIND_KEYWORD[kind],
    ],
    story: [
      `${cap(subject)}. Original medium: ${medium.toLowerCase()}, by ${ARTIST}.`,
      ...(seriesInfo ? [seriesInfo.note] : []),
      editionText,
    ],
    hanging: [HANGING[kind]],
    collections,
    productPath: `/product/${id}/${path}`,
    price,
    listingPrice,
    priceCurrency: "USD",
    printMaterial,
    productFormat,
    productKind: kind === "blanket" || kind === "mug" ? kind : "wall-art",
    listingSizes: sizes,
    listingFeatures: FEATURES[featureIndex] ?? [],
    artworkGroup: key,
    related: companions(key, series),
  };
}

export const catalogAdditions: Artwork[] = ROWS.map(expand);

/** Image file slugs of every catalogue listing; the image manifest derives their variants from these. */
export const catalogImageSlugs: string[] = ROWS.map(slugOf);
