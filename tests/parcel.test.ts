import assert from "node:assert/strict";
import test from "node:test";

import { parseParcelGml } from "../lib/catastro/parcel.ts";
import { SAMPLE_PARCEL_RC } from "./fixtures.ts";

const SAMPLE_GML = `<?xml version="1.0"?>
<FeatureCollection numberReturned="1" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:cp="http://inspire.ec.europa.eu/schemas/cp/4.0">
  <member>
    <cp:CadastralParcel>
      <cp:areaValue uom="m2">62</cp:areaValue>
      <cp:geometry>
        <gml:MultiSurface srsName="http://www.opengis.net/def/crs/EPSG/0/25830">
          <gml:surfaceMember>
            <gml:Surface><gml:patches><gml:PolygonPatch><gml:exterior>
              <gml:LinearRing>
                <gml:posList srsDimension="2" count="9">222843.09 4719479.85 222844.59 4719480.89 222848.38 4719483.51 222848.95 4719483.87 222851.51 4719480.4 222854.45 4719476.43 222848.29 4719473.23 222846.69 4719475.26 222843.09 4719479.85</gml:posList>
              </gml:LinearRing>
            </gml:exterior></gml:PolygonPatch></gml:patches></gml:Surface>
          </gml:surfaceMember>
        </gml:MultiSurface>
      </cp:geometry>
      <cp:nationalCadastralReference>${SAMPLE_PARCEL_RC}</cp:nationalCadastralReference>
    </cp:CadastralParcel>
  </member>
</FeatureCollection>`;

test("parses official parcel geometry and dimensions", () => {
  const parcel = parseParcelGml(SAMPLE_GML);

  assert.equal(parcel.referenciaCatastral, SAMPLE_PARCEL_RC);
  assert.equal(parcel.officialAreaM2, 62);
  assert.equal(parcel.polygons.length, 1);
  assert.equal(parcel.polygons[0][0].length, 9);
  assert.equal(parcel.edgeLengthsM.length, 8);
  assert.ok(parcel.calculatedAreaM2 > 50);
  assert.ok(parcel.calculatedAreaM2 < 70);
  assert.ok(parcel.perimeterM > 20);
  assert.ok(parcel.polygons[0][0][0][0] > 42);
  assert.ok(parcel.polygons[0][0][0][1] < -6);
});

test("rejects empty WFS results", () => {
  assert.throws(
    () => parseParcelGml('<FeatureCollection numberReturned="0" />'),
    /no encontró/,
  );
});
