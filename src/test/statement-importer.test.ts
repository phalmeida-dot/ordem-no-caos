import { describe, expect, it } from "vitest";
import { markDuplicates, parseStatement } from "@/offline/statementImporter";

describe("statementImporter (OFX e CSV 100% offline)", () => {
  it("interpreta OFX 1.x SGML e detecta duplicados pelo FITID", () => {
    const ofx = `
OFXHEADER:100
CHARSET:1252
<OFX>
  <BANKMSGSRSV1>
    <STMTTRNRS>
      <STMTRS>
        <BANKACCTFROM><ACCTID>12345-6</BANKACCTFROM>
        <BANKTRANLIST>
          <STMTTRN>
            <TRNTYPE>DEBIT
            <DTPOSTED>20261215120000
            <TRNAMT>-125.50
            <FITID>FIT-001
            <NAME>SUPERMERCADO CENTRAL
          </STMTTRN>
          <STMTTRN>
            <TRNTYPE>CREDIT
            <DTPOSTED>20261216120000
            <TRNAMT>3500.00
            <FITID>FIT-002
            <NAME>REMUNERACAO
          </STMTTRN>
        </BANKTRANLIST>
      </STMTRS>
    </STMTTRNRS>
  </BANKMSGSRSV1>
</OFX>`;
    const res = parseStatement(ofx, "extrato.ofx");
    expect(res.format).toBe("ofx");
    expect(res.accountId).toBe("12345-6");
    expect(res.transactions).toHaveLength(2);
    expect(res.transactions[0]).toMatchObject({ date: "2026-12-15", amount: -125.5, type: "expense", fitId: "FIT-001" });

    const checked = markDuplicates(res.transactions, new Set(["FIT-001"]));
    expect(checked[0].isDuplicate).toBe(true);
    expect(checked[1].isDuplicate).toBe(false);
  });

  it("interpreta CSV brasileiro com ponto e vírgula e vírgula decimal", () => {
    const csv = "Data;Descrição;Valor\n10/12/2026;Padaria Pão Quente;-24,90\n11/12/2026;Reembolso;1.250,00";
    const res = parseStatement(csv, "banco.csv");
    expect(res.format).toBe("csv");
    expect(res.transactions).toHaveLength(2);
    expect(res.transactions[0]).toMatchObject({ date: "2026-12-10", amount: -24.9, type: "expense" });
    expect(res.transactions[1]).toMatchObject({ date: "2026-12-11", amount: 1250, type: "income" });
  });
});
