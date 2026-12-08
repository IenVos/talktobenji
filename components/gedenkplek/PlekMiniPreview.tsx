"use client";

/**
 * Compact voorbeeldkaartje van een Troostplek, voor op de betaalpagina. Zodra een
 * maker vanaf de eigen plek doorklikt (met de beheer-sleutel op het apparaat), toont
 * de checkout de EIGEN plek i.p.v. het Storm-voorbeeld, zodat het persoonlijk voelt.
 */

const serif = {
  fontFamily:
    '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, Cambria, "Times New Roman", serif',
};

function datumRegel(vanaf?: string | null, tot?: string | null) {
  if (vanaf && tot) return `${vanaf}  ·  ${tot}`; // middot, geen gedachtestreepje
  return vanaf || tot || "";
}

export function PlekMiniPreview({
  naam,
  fotoUrl,
  vanaf,
  tot,
  herinnering,
}: {
  naam: string;
  fotoUrl?: string | null;
  vanaf?: string | null;
  tot?: string | null;
  herinnering?: string | null;
}) {
  const datums = datumRegel(vanaf, tot);
  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[1.75rem] border border-stone-200 bg-white shadow-lg">
      {/* Zachte avondlucht, net als op de plek zelf */}
      <div
        className="relative h-28 w-full"
        style={{
          background:
            "linear-gradient(180deg, #32507d 0%, #3d5c8a 22%, #6b90b9 60%, #b5cce1 85%, #e9eef1 100%)",
        }}
      />
      <div className="-mt-14 flex flex-col items-center px-6 pb-7">
        <div className="h-24 w-24 overflow-hidden rounded-full border-[5px] border-white bg-stone-100 shadow-xl">
          {fotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fotoUrl}
              alt={naam}
              style={{ objectPosition: "50% 32%" }}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-stone-300">
              <span style={serif} className="text-4xl">
                {naam.charAt(0)}
              </span>
            </div>
          )}
        </div>
        <h3 style={serif} className="mt-3 text-[26px] leading-tight text-stone-800">
          {naam}
        </h3>
        {datums && (
          <p style={serif} className="mt-1 text-[13px] tracking-[0.18em] text-stone-400">
            {datums}
          </p>
        )}
        {herinnering?.trim() && (
          <p
            style={serif}
            className="mt-3 line-clamp-3 text-center text-[14px] italic leading-relaxed text-stone-500"
          >
            {herinnering}
          </p>
        )}
      </div>
    </div>
  );
}
