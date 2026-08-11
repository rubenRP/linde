import assert from "node:assert/strict";
import test from "node:test";

import {
  parseCatastroCoordinatesXml,
  toWgs84,
} from "../lib/catastro/coordinates.ts";

test("parses WGS84 coordinates from Catastro XML", () => {
  const xml = `
    <consulta_coordenadas>
      <control><cucoor>1</cucoor><cuerr>0</cuerr></control>
      <coordenadas><coord>
        <geo>
          <xcen>-3.70379</xcen>
          <ycen>40.41678</ycen>
          <srs>EPSG:4326</srs>
        </geo>
        <ldt>CL EJEMPLO 1 MUNICIPIO (PROVINCIA)</ldt>
      </coord></coordenadas>
    </consulta_coordenadas>`;

  const result = toWgs84(parseCatastroCoordinatesXml(xml));
  assert.equal(result.lng, -3.70379);
  assert.equal(result.lat, 40.41678);
  assert.match(result.address ?? "", /CL EJEMPLO 1/);
});

test("surfaces Catastro coordinate errors", () => {
  const xml = `
    <consulta_coordenadas>
      <control><cucoor>0</cucoor><cuerr>1</cuerr></control>
      <lerr><err><des>Referencia no encontrada</des></err></lerr>
    </consulta_coordenadas>`;

  assert.throws(
    () => parseCatastroCoordinatesXml(xml),
    /Referencia no encontrada/,
  );
});
