import {
  editAtk,
} from "./editAtk.mjs";

import {
  applyAppearance,
  themeClasses,
  nomeDaCondicao,
} from "./ui.mjs";

import {
  apagarCampo,
  proximaChave,
} from "./dados.mjs";

// Referências explícitas: os atalhos globais destas APIs saem do Foundry na v15.
const { renderTemplate } = foundry.applications.handlebars;
const Dialog = foundry.appv1.api.Dialog;

export const listFont = {
  "Arial":"Arial",
  "Arial Narrow":"Arial Narrow",
  "Signika":"Signika",
  "Creepster":"Creepster",
  "Poppins":"Poppins",
  "Roboto":"Roboto",
  "Roboto Condensed":"Roboto Condensed",
  "Roboto Mono":"Roboto Mono",
  "Tektur":"Tektur",
  "Josefin Sans":"Josefin Sans",
  "Bebas Neue":"Bebas Neue",
  "Goldman":"Goldman",
  "Anton":"Anton",
  "Patrick Hand SC":"Patrick Hand SC",
  "Pirata One":"Pirata One",
  "Prompt":"Prompt",
  "Teko":"Teko",
  "Russo One":"Russo One",
  "Righteous":"Righteous",
  "Pathway Gothic One":"Pathway Gothic One",
  "Quantico":"Quantico",
  "Staatliches":"Staatliches",
  "Secular One":"Secular One",
};

export const listBg = [
  "bleuclair",
  "violetclair",
  "violet",
  "bleufonce"
];

// Changes XML to JSON
export const xmlToJson = function (xml) {
  // Create the return object
  var obj = {};

  if (xml.nodeType == 1) { // element
      // do attributes
      if (xml.attributes.length > 0) {
          obj["@attributes"] = {};
          for (var j = 0; j < xml.attributes.length; j++) {
              var attribute = xml.attributes.item(j);
              obj["@attributes"][attribute.nodeName] = attribute.nodeValue;
          }
      }
  } else if (xml.nodeType == 3) { // text
      obj = xml.nodeValue;
  }

  // do children
  if (xml.hasChildNodes()) {
      for (var i = 0; i < xml.childNodes.length; i++) {
          var item = xml.childNodes.item(i);
          var nodeName = item.nodeName;
          if (typeof (obj[nodeName]) == "undefined") {
              obj[nodeName] = xmlToJson(item);
          } else {
              if (typeof (obj[nodeName].push) == "undefined") {
                  var old = obj[nodeName];
                  obj[nodeName] = [];
                  obj[nodeName].push(old);
              }
              obj[nodeName].push(xmlToJson(item));
          }
      }
  }
  return obj;
};

export const parseXML = function (xml) {
  var dom = null;
  if (window.DOMParser) {
      try {
          dom = (new DOMParser()).parseFromString(xml, "text/xml");
      }
      catch (e) { dom = null; }
  }
  else if (window.ActiveXObject) {
      try {
          dom = new ActiveXObject('Microsoft.XMLDOM');
          dom.async = false;
          if (!dom.loadXML(xml)) // parse error ..

              window.alert(dom.parseError.reason + dom.parseError.srcText);
      }
      catch (e) { dom = null; }
  }
  else
      alert("cannot parse xml string!");
  return dom;
};

/*	This work is licensed under Creative Commons GNU LGPL License.

    License: http://creativecommons.org/licenses/LGPL/2.1/
   Version: 0.9
    Author:  Stefan Goessner/2006
    Web:     http://goessner.net/
*/
export const xml2json = function (xml, tab) {
  var X = {
      toObj: function (xml) {
          var o = {};
          if (xml.nodeType == 1) {   // element node ..
              if (xml.attributes.length)   // element with attributes  ..
                  for (var i = 0; i < xml.attributes.length; i++)
                      o["" + xml.attributes[i].nodeName] = (xml.attributes[i].nodeValue || "").toString();
              if (xml.firstChild) { // element has child nodes ..
                  var textChild = 0, cdataChild = 0, hasElementChild = false;
                  for (var n = xml.firstChild; n; n = n.nextSibling) {
                      if (n.nodeType == 1) hasElementChild = true;
                      else if (n.nodeType == 3 && n.nodeValue.match(/[^ \f\n\r\t\v]/)) textChild++; // non-whitespace text
                      else if (n.nodeType == 4) cdataChild++; // cdata section node
                  }
                  if (hasElementChild) {
                      if (textChild < 2 && cdataChild < 2) { // structured element with evtl. a single text or/and cdata node ..
                          X.removeWhite(xml);
                          for (var n = xml.firstChild; n; n = n.nextSibling) {
                              if (n.nodeType == 3)  // text node
                                  o["#text"] = X.escape(n.nodeValue);
                              else if (n.nodeType == 4)  // cdata node
                                  o["#cdata"] = X.escape(n.nodeValue);
                              else if (o[n.nodeName]) {  // multiple occurence of element ..
                                  if (o[n.nodeName] instanceof Array)
                                      o[n.nodeName][o[n.nodeName].length] = X.toObj(n);
                                  else
                                      o[n.nodeName] = [o[n.nodeName], X.toObj(n)];
                              }
                              else  // first occurence of element..
                                  o[n.nodeName] = X.toObj(n);
                          }
                      }
                      else { // mixed content
                          if (!xml.attributes.length)
                              o = X.escape(X.innerXml(xml));
                          else
                              o["#text"] = X.escape(X.innerXml(xml));
                      }
                  }
                  else if (textChild) { // pure text
                      if (!xml.attributes.length)
                          o = X.escape(X.innerXml(xml));
                      else
                          o["#text"] = X.escape(X.innerXml(xml));
                  }
                  else if (cdataChild) { // cdata
                      if (cdataChild > 1)
                          o = X.escape(X.innerXml(xml));
                      else
                          for (var n = xml.firstChild; n; n = n.nextSibling)
                              o["#cdata"] = X.escape(n.nodeValue);
                  }
              }
              if (!xml.attributes.length && !xml.firstChild) o = null;
          }
          else if (xml.nodeType == 9) { // document.node
              o = X.toObj(xml.documentElement);
          }
          else
              alert("unhandled node type: " + xml.nodeType);
          return o;
      },
      toJson: function (o, name, ind) {
          var json = name ? ("\"" + name + "\"") : "";
          if (o instanceof Array) {
              for (var i = 0, n = o.length; i < n; i++)
                  o[i] = X.toJson(o[i], "", ind + "\t");
              json += (name ? ":[" : "[") + (o.length > 1 ? ("\n" + ind + "\t" + o.join(",\n" + ind + "\t") + "\n" + ind) : o.join("")) + "]";
          }
          else if (o == null)
              json += (name && ":") + "null";
          else if (typeof (o) == "object") {
              var arr = [];
              for (var m in o)
                  arr[arr.length] = X.toJson(o[m], m, ind + "\t");
              json += (name ? ":{" : "{") + (arr.length > 1 ? ("\n" + ind + "\t" + arr.join(",\n" + ind + "\t") + "\n" + ind) : arr.join("")) + "}";
          }
          else if (typeof (o) == "string")
              json += (name && ":") + "\"" + o.toString() + "\"";
          else
              json += (name && ":") + o.toString();
          return json;
      },
      innerXml: function (node) {
          var s = ""
          if ("innerHTML" in node)
              s = node.innerHTML;
          else {
              var asXml = function (n) {
                  var s = "";
                  if (n.nodeType == 1) {
                      s += "<" + n.nodeName;
                      for (var i = 0; i < n.attributes.length; i++)
                          s += " " + n.attributes[i].nodeName + "=\"" + (n.attributes[i].nodeValue || "").toString() + "\"";
                      if (n.firstChild) {
                          s += ">";
                          for (var c = n.firstChild; c; c = c.nextSibling)
                              s += asXml(c);
                          s += "</" + n.nodeName + ">";
                      }
                      else
                          s += "/>";
                  }
                  else if (n.nodeType == 3)
                      s += n.nodeValue;
                  else if (n.nodeType == 4)
                      s += "<![CDATA[" + n.nodeValue + "]]>";
                  return s;
              };
              for (var c = node.firstChild; c; c = c.nextSibling)
                  s += asXml(c);
          }
          return s;
      },
      escape: function (txt) {
          return txt.replace(/[\\]/g, "\\\\")
              .replace(/[\"]/g, '\\"')
              .replace(/[\n]/g, '\\n')
              .replace(/[\r]/g, '\\r');
      },
      removeWhite: function (e) {
          e.normalize();
          for (var n = e.firstChild; n;) {
              if (n.nodeType == 3) {  // text node
                  if (!n.nodeValue.match(/[^ \f\n\r\t\v]/)) { // pure whitespace text node
                      var nxt = n.nextSibling;
                      e.removeChild(n);
                      n = nxt;
                  }
                  else
                      n = n.nextSibling;
              }
              else if (n.nodeType == 1) {  // element node
                  X.removeWhite(n);
                  n = n.nextSibling;
              }
              else                      // any other node
                  n = n.nextSibling;
          }
          return e;
      }
  };
  if (xml.nodeType == 9) // document node
      xml = xml.documentElement;
  var json = X.toJson(X.toObj(X.removeWhite(xml)), xml.nodeName, "\t").replace(/#quot;/g, "\\\"" );
  return "{\n" + tab + (tab ? json.replace(/\t/g, tab) : json.replace(/\t|\n/g, "")) + "\n}";
}

function processChainedAdvantages(pwr) {
  let listBonusTalent = [];

  if(pwr.chainedadvantages?.chainedadvantage ?? null !== null) {
    if(Array.isArray(pwr.chainedadvantages.chainedadvantage)) {
      for(let adv of pwr.chainedadvantages.chainedadvantage) {
        listBonusTalent.push(adv.name);
      }
    } else {
      listBonusTalent.push(pwr.chainedadvantages.chainedadvantage.name);
    }
  }

  return listBonusTalent;
}

function processTraitsMod(pwr) {
  let traitsMods = [];

  if(pwr?.traitmods?.traitmod ?? null !== null) {
    if(Array.isArray(pwr.traitmods.traitmod)) {
      for(let trait of pwr.traitmods.traitmod) {
        traitsMods.push(`${trait.name} ${trait.bonus}`);
      }
    } else {
      traitsMods.push(`${pwr.traitmods.traitmod.name} ${pwr.traitmods.traitmod.bonus}`);
    }
  }

  return `<p>${traitsMods.join(" / ")}</p>`;
}

function countPwr(objet, type, profondeur = 0) {
  const pwr = type === "otherpowers" ? objet?.otherpowers?.power ?? null : objet?.alternatepowers?.power ?? null;

  if(pwr !== null) {
    if(Array.isArray(pwr)) {
      for (let cle of pwr) {
        profondeur = Math.max(profondeur, countPwr(cle, type, profondeur + 1));
      }
    } else {
        profondeur = Math.max(profondeur, countPwr(pwr, type, profondeur + 1));
    }
  }

  return profondeur;
}

async function processAlternatePower(actor, pwr, itm, otherpowers=false) {
  const alternate = otherpowers ? pwr?.otherpowers?.power ?? null : pwr?.alternatepowers?.power ?? null;
  const isOtherPower = otherpowers ? "standard" : "alternatif";
  const costNull = otherpowers ? true : false;
  let listTalents = [];
  let add = true;
  let newDescription = itm.system.notes;
  let listPwrName = [];
  let listPwrDetails = {};

  if(alternate !== null) {
    if(Array.isArray(alternate)) {
      for(let aPwr of alternate) {
        if(itm.system.link !== "") add = false;

        const pPowers = await processPowers(actor, aPwr, add, isOtherPower, itm._id, costNull);
        listPwrDetails = foundry.utils.mergeObject(listPwrDetails, pPowers.listPwrDetails);
        listPwrName = listPwrName.concat(pPowers.listPwrName);
        listTalents = listTalents.concat(pPowers.talents);

        if(add === false) {
          newDescription += `<h3>${aPwr.name}</h3>`;
          newDescription += `<p>${aPwr.description}</p>`;
          newDescription += `<p>${aPwr.summary}</p>`;
        }
      }
    } else {
      if(itm.system.link !== "") add = false;

      const pPowers = await processPowers(actor, alternate, add, isOtherPower, itm._id, costNull);
      listPwrDetails = foundry.utils.mergeObject(listPwrDetails, pPowers.listPwrDetails);
      listPwrName = listPwrName.concat(pPowers.listPwrName);
      listTalents = listTalents.concat(pPowers.talents);

      if(add === false) {
        newDescription += `<h3>${alternate.name}</h3>`;
        newDescription += `<p>${alternate.description}</p>`;
        newDescription += `<p>${alternate.summary}</p>`;
      }
    }
  }

  if(itm.system.link !== "") actor.items.get(itm._id).update({[`system.notes`]:newDescription});

  return {
    powerDetails:listPwrDetails,
    powerName:listPwrName,
    talents:listTalents
  };
}

export async function processPowers(actor, pouvoirs, createItm=true, special="standard", link="", costNull=false) {
  let listBonusTalent = [];
  let listPwrName = [];
  let listPwrDetails = {};
  let listPwrWhoCanLostCost = [];
  let pwrName = '';
  let pwrDescription = '';

  if(pouvoirs !== null) {
    if(Array.isArray(pouvoirs)) {
      for(let pwr of pouvoirs) {
        const pName = pwr.name.replace('.', ' ');
        const descriptors = {};
        const extras = {};
        const defauts = {};
        const pwrDescri = pwr.description === null ? "" : pwr.description;
        let description = pwrDescri !== "" ? `<p>${pwrDescri}</p>` : "";
        description += processTraitsMod(pwr);

        if(pwr.descriptors?.descriptor ?? null !== null) {
          if(Array.isArray(pwr.descriptors.descriptor)) {
            for(let dsc of pwr.descriptors.descriptor) {
              const index = Object.keys(descriptors).length;
              descriptors[index] = dsc.name
            }
          } else {
            const index = Object.keys(descriptors).length;
            descriptors[index] = pwr.descriptors.descriptor.name
          }
        }

        if(pwr.extras?.extra ?? null !== null) {
          if(Array.isArray(pwr.extras.extra)) {
            for(let xtr of pwr.extras.extra) {
              const index = Object.keys(extras).length;
              extras[index] = {
                name:xtr.name,
                data:{
                  type:"extra",
                  description:xtr.description,
                  cout:{
                    fixe:true,
                    rang:false,
                    value:0
                  }
                }
              }
            }
          } else {
            const index = Object.keys(extras).length;
              extras[index] = {
                name:pwr.extras.extra.name,
                data:{
                  type:"extra",
                  description:pwr.extras.extra.description,
                  cout:{
                    fixe:true,
                    rang:false,
                    value:0
                  }
                }
              }
          }
        }

        if(pwr.flaws?.flaw ?? null !== null) {
          if(Array.isArray(pwr.flaws.flaw)) {
            for(let xtr of pwr.flaws.flaw) {
              const index = Object.keys(defauts).length;
              defauts[index] = {
                name:xtr.name,
                data:{
                  type:"extra",
                  description:xtr.description,
                  cout:{
                    fixe:true,
                    rang:false,
                    value:0
                  }
                }
              }
            }
          } else {
            const index = Object.keys(defauts).length;
            defauts[index] = {
                name:pwr.flaws.flaw.name,
                data:{
                  type:"extra",
                  description:pwr.flaws.flaw.description,
                  cout:{
                    fixe:true,
                    rang:false,
                    value:0
                  }
                }
              }
          }
        }

        listBonusTalent = listBonusTalent.concat(processChainedAdvantages(pwr));

        listPwrName.push(pName);
        listPwrDetails[pName] = {
          ranks:pwr.ranks
        };

        if(createItm) {
          const ranks = pwr.ranks;
          const cost = pwr.cost.value;
          const costCalc = costCalculate(ranks, cost);
          const calc = costCalc.parrang;
          const mod = costCalc.mod;
          let name = pwr.name.split(':');

          let itm = {
            name: name[0],
            type: 'pouvoir',
            img: "systems/mutants-and-masterminds-3e/assets/icons/pouvoir.svg",
            system:{
              effetsprincipaux:name.slice(1).join(', '),
              special:special,
              link:link,
              descripteurs:descriptors,
              notes:`<p>${pwr.summary}</p>`,
              effets:description,
              extras:extras,
              defauts:defauts,
              cout:{
                rang:ranks,
                parrang:calc,
                divers:costNull ? mod-(mod+(ranks*calc))+1 : mod
              }
            }
          };
          const itemCreate = await Item.create(itm, {parent: actor});

          const oPwr = link === "" ? await processAlternatePower(actor, pwr, itemCreate, true) : await processAlternatePower(actor, pwr, itemCreate, true);
          const aPwr = link === "" ? await processAlternatePower(actor, pwr, itemCreate, false) : await processAlternatePower(actor, pwr, itemCreate, false);
          listPwrName = listPwrName.concat(oPwr.powerName);
          listPwrName = listPwrName.concat(aPwr.powerName);
          listPwrDetails = foundry.utils.mergeObject(listPwrDetails, oPwr.powerDetails);
          listPwrDetails = foundry.utils.mergeObject(listPwrDetails, aPwr.powerDetails);
          listBonusTalent = listBonusTalent.concat(oPwr.talents);
          listBonusTalent = listBonusTalent.concat(aPwr.talents);

          const modPwrO = countPwr(pwr, "otherpowers");
          const modPwrA = countPwr(pwr, "alternatepowers");
          const totalMod = modPwrO+modPwrA;

          if(totalMod > 0 && !costNull) await itemCreate.update({[`system.cout.divers`]:itm.system.cout.divers-totalMod});
          else if(totalMod > 0 && link !== "") await actor.items.get(link).update({[`system.cout.divers`]:actor.items.get(link).system.cout.divers-totalMod});

          const total = itemCreate.system.cout.total;
          if(total > 1 && (pwr?.alternatepowers?.power ?? null) == null) listPwrWhoCanLostCost.push(itemCreate._id);

          listPwrDetails[pName]._id = itemCreate._id;
        } else {
          pwrName = pName;
          pwrDescription = description;
        }
      }
    } else {
      const pwr = pouvoirs;
      const descriptors = {};
      const extras = {};
      const defauts = {};
      const pwrDescri = pwr.description === null ? "" : pwr.description;
      let description = pwrDescri !== "" ? `<p>${pwrDescri}</p>` : "";
      description += processTraitsMod(pwr);

      if(pwr.descriptors?.descriptor ?? null !== null) {
        if(Array.isArray(pwr.descriptors.descriptor)) {
          for(let dsc of pwr.descriptors.descriptor) {
            const index = Object.keys(descriptors).length;
            descriptors[index] = dsc.name
          }
        } else {
          const index = Object.keys(descriptors).length;
          descriptors[index] = pwr.descriptors.descriptor.name
        }
      }

      if(pwr.extras?.extra ?? null !== null) {
        if(Array.isArray(pwr.extras.extra)) {
          for(let xtr of pwr.extras.extra) {
            const index = Object.keys(extras).length;
            extras[index] = {
              name:xtr.name,
              data:{
                type:"extra",
                description:xtr.description,
                cout:{
                  fixe:true,
                  rang:false,
                  value:0
                }
              }
            }
          }
        } else {
          const index = Object.keys(extras).length;
            extras[index] = {
              name:pwr.extras.extra.name,
              data:{
                type:"extra",
                description:pwr.extras.extra.description,
                cout:{
                  fixe:true,
                  rang:false,
                  value:0
                }
              }
            }
        }
      }

      if(pwr.flaws?.flaw ?? null !== null) {
        if(Array.isArray(pwr.flaws.flaw)) {
          for(let xtr of pwr.flaws.flaw) {
            const index = Object.keys(defauts).length;
            defauts[index] = {
              name:xtr.name,
              data:{
                type:"extra",
                description:xtr.description,
                cout:{
                  fixe:true,
                  rang:false,
                  value:0
                }
              }
            }
          }
        } else {
          const index = Object.keys(defauts).length;
          defauts[index] = {
              name:pwr.flaws.flaw.name,
              data:{
                type:"extra",
                description:pwr.flaws.flaw.description,
                cout:{
                  fixe:true,
                  rang:false,
                  value:0
                }
              }
            }
        }
      }

      listBonusTalent = listBonusTalent.concat(processChainedAdvantages(pwr));
      let tempName = pwr.name.replaceAll('(', '').replaceAll(')', '').replaceAll('.', '');
      listPwrName.push(tempName);
      listPwrDetails[tempName] = {
        ranks:pwr.ranks,
        elements:pwr.elements,
      };

      if(createItm) {
        const ranks = parseInt(pwr.ranks);
        const cost = parseInt(pwr.cost.value);
        const costCalc = costCalculate(ranks, cost);
        const calc = costCalc.parrang;
        const mod = costCalc.mod;
        let name = pwr.name.split(':');

        let itm = {
          name: name[0],
          type: 'pouvoir',
          img: "systems/mutants-and-masterminds-3e/assets/icons/pouvoir.svg",
          system:{
            effetsprincipaux:name.slice(1).join(', '),
            special:special,
            link:link,
            descripteurs:descriptors,
            notes:`<p>${pwr.summary}</p>`,
            effets:description,
            extras:extras,
            defauts:defauts,
            cout:{
              rang:ranks,
              parrang:calc,
              divers:costNull ? mod-(mod+(ranks*calc))+1 : mod
            }
          }
        };
        if(isNaN(itm.system.cout.rang)){
          itm.system.cout.rang=0
        }
         if(isNaN(itm.system.cout.divers)){
          itm.system.cout.divers=0
        }
        const itemCreate = await Item.create(itm, {parent: actor});

        const oPwr = link === "" ? await processAlternatePower(actor, pwr, itemCreate, true) : await processAlternatePower(actor, pwr, itemCreate, true);
        const aPwr = link === "" ? await processAlternatePower(actor, pwr, itemCreate, false) : await processAlternatePower(actor, pwr, itemCreate, false);
        listPwrName = listPwrName.concat(oPwr.powerName);
        listPwrName = listPwrName.concat(aPwr.powerName);
        listPwrDetails = foundry.utils.mergeObject(listPwrDetails, oPwr.powerDetails);
        listPwrDetails = foundry.utils.mergeObject(listPwrDetails, aPwr.powerDetails);
        listBonusTalent = listBonusTalent.concat(oPwr.talents);
        listBonusTalent = listBonusTalent.concat(aPwr.talents);

        const total = itemCreate.system.cout.total;
        if(total > 5 && (pwr?.alternatepowers?.power ?? null) == null) listPwrWhoCanLostCost.push(itemCreate._id);
        listPwrDetails[tempName]._id = itemCreate._id;
      } else {
        pwrName = pwr.name;
        pwrDescription = description;
      }
    }
  }

  return {
    talents:listBonusTalent,
    name:pwrName,
    description:pwrDescription,
    listPwrName:listPwrName,
    listPwrDetails:listPwrDetails,
    listPwrWhoCanLostCost:listPwrWhoCanLostCost
  }
}

/** Número do texto importado, ou o padrão quando não há número (campo ausente ou vazio). */
function numeroOu(valor, padrao = 0) {
  const n = Number(valor);

  return (valor === null || valor === undefined || valor === '' || !Number.isFinite(n)) ? padrao : n;
}

/**
 * Graduação do efeito de um ataque importado: sai da CD (CD menos a base da resistência) e, quando a fonte
 * não traz a CD (ficha colada em texto), do efeito escrito nela.
 */
function efeitoImportado(att, base) {
  const cd = numeroOu(att?.dc, null);

  return cd === null ? numeroOu(att?.effect, 0) : cd - base;
}

export async function processImport(actor, data, actorType='personnage') {
  const attributes = data.attributes.attribute;
  const attacks = data.attacks?.attack ?? null;
  const skills = data.skills.skill;
  const defenses = data.defenses.defense;
  const talents = data.advantages?.advantage ?? null;
  const pouvoirs = data.powers?.power ?? null;
  const complications = data.complications?.complication ?? null;
  const equipements = data.gear?.item ?? null;
  const langues = data.languages?.language ?? null;
  const resources = data?.resources?.resource ?? null;
  const update = {};
  const attributsTRA = {
    "Strength":"force",
    "Stamina":"endurance",
    "Agility":"agilite",
    "Dexterity":"dexterite",
    "Fighting":"combativite",
    "Awareness":"sensibilite",
    "Presence":"presence",
    "Intellect":"intelligence",
  };
  const attributsShort = {
    "STR":"for",
    "STA":"end",
    "AGI":"agi",
    "DEX":"dex",
    "FGT":"cbt",
    "AWA":"sns",
    "PRE":"prs",
    "INT":"int"
  };
  const skillsTRA = {
    "Acrobaties":"acrobaties",
    "Acrobatics":"acrobaties",
    "Athlétisme":"athletisme",
    "Athletics":"athletisme",
    "Discrétion":"discretion",
    "Stealth":"discretion",
    "Duperie":"duperie",
    "Deception":"duperie",
    "Habileté":"habilete",
    "Sleight of Hand":"habilete",
    "Intimidation":"intimidation",
    "Intimidation":"intimidation",
    "Investigation":"investigation",
    "Investigation":"investigation",
    "Perception":"perception",
    "Perception":"perception",
    "Perspicacité":"perspicacite",
    "Insight":"perspicacite",
    "Persuasion":"persuasion",
    "Persuasion":"persuasion",
    "Soins médicaux":"soins",
    "Treatment":"soins",
    "Technologie":"technologie",
    "Technology":"technologie",
    "Véhicules":"vehicules",
    "Vehicles":"vehicules",
    "Expertise":"expertise",
    "Expertise":"expertise",
    "Combat au contact":"combatcontact",
    "Close Combat":"combatcontact",
    "Combat à distance":"combatdistance",
    "Ranged Combat":"combatdistance",
  };
  const defensesTRA = {
    "Defense":"defense",
    "Dodge":"esquive",
    "Parry":"parade",
    "Fortitude":"vigueur",
    "Toughness":"robustesse",
    "Will":"volonte"
  };
  const tailleTRA = {
    "Miniscule":"Insignifiante",
    "-":"infime",
    "Diminutive":"minuscule",
    "Tiny":"minime",
    "Small":"petite",
    "Medium":"intermediaire",
    "Large":"grand",
    "Huge":"enorme",
    "Gargantuan":"gigantesque",
    "Colossal":"colossal",
    "Awesome":"titanesque",
  };
  let listBonusTalent = [];
  let listSkill = {
    combatcontact:{},
    combatdistance:{},
    expertise:{}
  }
  let alreadyAddAttack = [];
  let listAttack = {};
  let listCpc = {}
  let DCAttacks = {};
  let powerNames = [];
  let powerDetails = {};
  let listLangues = [];
  let endurance = 0;
  let combativite = 0;
  let sensibilite = 0;
  let agilite = 0;
  let totalAttrDef = {};

  if(actorType === 'personnage') {
    for(let attr of attributes) {
      if(attributsTRA[attr.name] === 'agilite') agilite = Number(attr.modified);
      if(attributsTRA[attr.name] === 'endurance') endurance = Number(attr.modified);
      if(attributsTRA[attr.name] === 'combativite') combativite = Number(attr.modified);
      if(attributsTRA[attr.name] === 'sensibilite') sensibilite = Number(attr.modified);

      update[`system.caracteristique.${attributsTRA[attr.name]}.base`] = Math.max(Number(attr.base), -5);
      update[`system.caracteristique.${attributsTRA[attr.name]}.divers`] = attr.text === '-' ? 0 : Number(attr.modified)-Number(attr.base);
      update[`system.caracteristique.${attributsTRA[attr.name]}.absente`] = attr.text === '-' && attr.cost.value === '-10' ? true : false;
    }

    totalAttrDef['Dodge'] = agilite;
    totalAttrDef['Parry'] = combativite;
    totalAttrDef['Fort'] = endurance;
    totalAttrDef['Tou'] = endurance;
    totalAttrDef['Fortitude'] = endurance;
    totalAttrDef['Toughness'] = endurance;
    totalAttrDef['Will'] = sensibilite;
  } else if(actorType === 'vehicule') {
    for(let attr of attributes) {
      if(attributsTRA[attr.name] === 'force') {
        update[`system.caracteristique.${attributsTRA[attr.name]}.rang`] = Number(attr.cost.value);
      }
    }
  }

  if(actorType === 'personnage') {
    for(let def of defenses) {
      update[`system.defense.${defensesTRA[def.name]}.base`] = Number(def.cost.value);
      update[`system.defense.${defensesTRA[def.name]}.divers`] = Math.max(Number(def.modified)-(Number(def.cost.value)+totalAttrDef[def.abbr]), 0);
    }
  } else if(actorType === 'vehicule') {
    for(let def of defenses) {
      if(defensesTRA[def.name] === 'robustesse' || defensesTRA[def.name] === 'defense') {
        update[`system.caracteristique.${defensesTRA[def.name]}.rang`] = Number(def.cost.value);
     }
    }
  } else if(actorType === 'qg') {
    for(let def of defenses) {
      if(defensesTRA[def.name] === 'robustesse' || defensesTRA[def.name] === 'defense') {
        update[`system.${defensesTRA[def.name]}`] = (Number(def.cost.value)*2)+6;
     }
    }
  }

  const prcPwrs = await processPowers(actor, pouvoirs, true);
  const listPwrWhoCanLostCost = prcPwrs.listPwrWhoCanLostCost;
  listBonusTalent = listBonusTalent.concat(prcPwrs.talents);
  powerNames = powerNames.concat(prcPwrs.listPwrName);
  powerDetails = foundry.utils.mergeObject(powerDetails, prcPwrs.listPwrDetails);

  if(resources !== null && actorType === 'personnage') {
    const ppusedPwr = Number(resources[1].spent)
    const ppusedPwrActor = actor.system.pp.pouvoirs;
    let ppDiff = ppusedPwrActor-ppusedPwr;

    if(ppusedPwr < ppusedPwrActor) {
      for(let pwr of listPwrWhoCanLostCost) {
        const getItm = actor.items.get(pwr);
        const resteCout = Number(getItm.system.cout.total);

        if((resteCout-ppDiff) < 1) {
          await getItm.update({[`system.cout.divers`]:getItm.system.cout.divers-Math.max((resteCout-ppDiff), 1)});
          ppDiff -= Math.max((resteCout-ppDiff), 1);
        } else {
          await getItm.update({[`system.cout.divers`]:getItm.system.cout.divers-ppDiff});
          break;
        }
      }
    }
  }

  if(langues !== null && actorType === 'personnage') {
    if(Array.isArray(langues)) {
      for(let lang of langues) {
        listLangues.push(lang.name);
      }
    }
  }

  if(complications !== null && actorType === 'personnage') {
    if(Array.isArray(complications)) {
      for(let cpc of complications) {
        const length = Object.keys(listCpc).length;

        listCpc[length] = {
          label:cpc.name,
          description:cpc.description,
        }
      }
    } else {
      const length = Object.keys(listCpc).length;

      listCpc[length] = {
        label:complications.name,
        description:complications.description,
      }
    }
  }

  if(equipements !== null && actorType === 'personnage') {
    if(Array.isArray(equipements)) {
      for(let eqp of equipements) {
        if(!eqp.name.includes('Dropped to Ground') && !eqp.name.includes('Grab') && !eqp.name.includes('Unarmed') && !eqp.name.includes('Throw')) {
          let eqpDdescription = `<p>${eqp.description}</p>`
          const eqpArray = eqp?.componentitems?.item ?? null;

          if(eqpArray !== null) {
            if(Array.isArray(eqpArray)) {
              for(let eArray of eqpArray) {
                const eqpPwr = eArray?.componentpowers?.power ?? null;
                const prcEqpPwr = await processPowers(actor, eqpPwr, false);
                const prcEqpPwrName = prcEqpPwr.name;
                const prcEqpPwrDesc = prcEqpPwr.description;
                powerNames = powerNames.concat(prcEqpPwr.listPwrName);
                powerDetails = foundry.utils.mergeObject(powerDetails, prcEqpPwr.listPwrDetails);

                eqpDdescription += `<h2>${prcEqpPwrName === '' ? eArray.name : prcEqpPwrName}</h2><p>${prcEqpPwrDesc == '' ? eArray.description : prcEqpPwrDesc}</p>`;
                listBonusTalent = listBonusTalent.concat(prcEqpPwr.talents);
              }
            }
            else {
              const eqpPwr = eqpArray?.componentpowers?.power ?? null;
              const prcEqpPwr = await processPowers(actor, eqpPwr, false);
              const prcEqpPwrName = prcEqpPwr.name;
              const prcEqpPwrDesc = prcEqpPwr.description;
              powerNames = powerNames.concat(prcEqpPwr.listPwrName);
              powerDetails = foundry.utils.mergeObject(powerDetails, prcEqpPwr.listPwrDetails);

              eqpDdescription += `<h2>${prcEqpPwrName === '' ? eqpArray.name : prcEqpPwrName}</h2><p>${prcEqpPwrDesc == '' ? eqpArray.description : prcEqpPwrDesc}</p>`;
              listBonusTalent = listBonusTalent.concat(prcEqpPwr.talents);
            }
          }


          let itm = {
            name: eqp.name,
            type: 'equipement',
            img: "systems/mutants-and-masterminds-3e/assets/icons/equipement.svg",
            system:{
              description:eqpDdescription,
              cout:Number(eqp.cost.value)
            }
          };

          await Item.create(itm, {parent: actor});
        }
      }
    } else {
      if(!equipements.name.includes('Dropped to Ground') && !equipements.name.includes('Grab') && !equipements.name.includes('Unarmed') && !equipements.name.includes('Throw')) {
        let eqpDdescription = `<p>${equipements.description}</p>`
        const eqpArray = equipements?.componentitems?.item ?? null;
        if(eqpArray !== null) {
          if(Array.isArray(eqpArray)) {
            for(let eArray of eqpArray) {
              const eqpPwr = eArray?.componentpowers?.power ?? null;
              const prcEqpPwr = await processPowers(actor, eqpPwr, false);
              const prcEqpPwrName = prcEqpPwr.name;
              const prcEqpPwrDesc = prcEqpPwr.description;
              powerNames = powerNames.concat(prcEqpPwr.listPwrName);
              powerDetails = foundry.utils.mergeObject(powerDetails, prcEqpPwr.listPwrDetails);

              eqpDdescription += `<h2>${prcEqpPwrName === '' ? eArray.name : prcEqpPwrName}</h2><p>${prcEqpPwrDesc == '' ? eArray.description : prcEqpPwrDesc}</p>`;
              listBonusTalent = listBonusTalent.concat(prcEqpPwr.talents);
            }
          }
          else {
            const eqpPwr = eqpArray?.componentpowers?.power ?? null;
            const prcEqpPwr = await processPowers(actor, eqpPwr, false);
            const prcEqpPwrName = prcEqpPwr.name;
            const prcEqpPwrDesc = prcEqpPwr.description;
            powerNames = powerNames.concat(prcEqpPwr.listPwrName);
            powerDetails = foundry.utils.mergeObject(powerDetails, prcEqpPwr.listPwrDetails);

            eqpDdescription += `<h2>${prcEqpPwrName === '' ? eqpArray.name : prcEqpPwrName}</h2><p>${prcEqpPwrDesc == '' ? eqpArray.description : prcEqpPwrDesc}</p>`;
            listBonusTalent = listBonusTalent.concat(prcEqpPwr.talents);
          }
        }

        let itm = {
          name: equipements.name,
          type: 'equipement',
          img: "systems/mutants-and-masterminds-3e/assets/icons/equipement.svg",
          system:{
            description:eqpDdescription,
            cout:Number(equipements.cost.value)
          }
        };

        await Item.create(itm, {parent: actor});
      }
    }
  } else if((equipements !== null && actorType === 'vehicule') || (equipements !== null && actorType === 'qg')) {
    if(Array.isArray(equipements)) {
      for(let eqp of equipements) {
        if(!eqp.name.includes('Dropped to Ground') && !eqp.name.includes('Grab') && !eqp.name.includes('Unarmed') && !eqp.name.includes('Throw')) {
          let eqpDdescription = `<p>${eqp.description}</p>`
          const eqpArray = eqp?.componentitems?.item ?? null;

          if(eqpArray !== null) {
            if(Array.isArray(eqpArray)) {
              for(let eArray of eqpArray) {
                const eqpPwr = eArray?.componentpowers?.power ?? null;
                const prcEqpPwr = await processPowers(actor, eqpPwr, false);
                const prcEqpPwrName = prcEqpPwr.name;
                const prcEqpPwrDesc = prcEqpPwr.description;
                powerNames = powerNames.concat(prcEqpPwr.listPwrName);
                powerDetails = foundry.utils.mergeObject(powerDetails, prcEqpPwr.listPwrDetails);

                eqpDdescription += `<h2>${prcEqpPwrName === '' ? eArray.name : prcEqpPwrName}</h2><p>${prcEqpPwrDesc == '' ? eArray.description : prcEqpPwrDesc}</p>`;
                listBonusTalent = listBonusTalent.concat(prcEqpPwr.talents);
              }
            }
            else {
              const eqpPwr = eqpArray?.componentpowers?.power ?? null;
              const prcEqpPwr = await processPowers(actor, eqpPwr, false);
              const prcEqpPwrName = prcEqpPwr.name;
              const prcEqpPwrDesc = prcEqpPwr.description;
              powerNames = powerNames.concat(prcEqpPwr.listPwrName);
              powerDetails = foundry.utils.mergeObject(powerDetails, prcEqpPwr.listPwrDetails);

              eqpDdescription += `<h2>${prcEqpPwrName === '' ? eqpArray.name : prcEqpPwrName}</h2><p>${prcEqpPwrDesc == '' ? eqpArray.description : prcEqpPwrDesc}</p>`;
              listBonusTalent = listBonusTalent.concat(prcEqpPwr.talents);
            }
          }

          if(update['system.particularite'] !== undefined) update[`system.particularite`] += `${eqp.name} : ${eqpDdescription}`;
          else update[`system.particularite`] = `${eqp.name} : ${eqpDdescription}`;
        }
      }
    } else {
      if(!equipements.name.includes('Dropped to Ground') && !equipements.name.includes('Grab') && !equipements.name.includes('Unarmed') && !equipements.name.includes('Throw')) {
        let eqpDdescription = `<p>${equipements.description}</p>`
        const eqpArray = equipements?.componentitems?.item ?? null;
        if(eqpArray !== null) {
          if(Array.isArray(eqpArray)) {
            for(let eArray of eqpArray) {
              const eqpPwr = eArray?.componentpowers?.power ?? null;
              const prcEqpPwr = await processPowers(actor, eqpPwr, false);
              const prcEqpPwrName = prcEqpPwr.name;
              const prcEqpPwrDesc = prcEqpPwr.description;
              powerNames = powerNames.concat(prcEqpPwr.listPwrName);
              powerDetails = foundry.utils.mergeObject(powerDetails, prcEqpPwr.listPwrDetails);

              eqpDdescription += `<h2>${prcEqpPwrName === '' ? eArray.name : prcEqpPwrName}</h2><p>${prcEqpPwrDesc == '' ? eArray.description : prcEqpPwrDesc}</p>`;
              listBonusTalent = listBonusTalent.concat(prcEqpPwr.talents);
            }
          }
          else {
            const eqpPwr = eqpArray?.componentpowers?.power ?? null;
            const prcEqpPwr = await processPowers(actor, eqpPwr, false);
            const prcEqpPwrName = prcEqpPwr.name;
            const prcEqpPwrDesc = prcEqpPwr.description;
            powerNames = powerNames.concat(prcEqpPwr.listPwrName);
            powerDetails = foundry.utils.mergeObject(powerDetails, prcEqpPwr.listPwrDetails);

            eqpDdescription += `<h2>${prcEqpPwrName === '' ? eqpArray.name : prcEqpPwrName}</h2><p>${prcEqpPwrDesc == '' ? eqpArray.description : prcEqpPwrDesc}</p>`;
            listBonusTalent = listBonusTalent.concat(prcEqpPwr.talents);
          }
        }

        if(update['system.particularite'] !== undefined) update[`system.particularite`] += `${eqp.name} : ${eqpDdescription}`;
        else update[`system.particularite`] = `${eqp.name} : ${eqpDdescription}`
      }
    }
  }

  if(talents !== null && actorType === 'personnage') {
    if(Array.isArray(talents)) {
      for(let tl of talents) {
        let itm = {
          name: tl.name.includes("Languages") !== false ? `${tl.name} (${listLangues.join(" / ")})` : tl.name,
          type: 'talent',
          img: "systems/mutants-and-masterminds-3e/assets/icons/talent.svg",
          system:{
            description:tl.description,
            rang:listBonusTalent.includes(tl.name) ? 0 : Number(tl.cost.value),
            equipement: tl.name.match("Équipement|Equipment|équipement|equipment/i") ? true : false
          }
        };

        await Item.create(itm, {parent: actor});
      }
    }
  }

  if(attacks !== null) {
    if(Array.isArray(attacks)) {
      for(let att of attacks) {
        DCAttacks[att.name.split(":")[0]] = efeitoImportado(att, 15);
      }
    } else {
      DCAttacks[attacks.name.split(":")[0]] = efeitoImportado(attacks, 15);
    }
  }

  const conditionsVOId = {
    "controlled":"controlled",
    "impaired":"decreased",
    "fatigued":"tired",
    "disabled":"disabled",
    "dazed":"dazed",
    "immobile":"stuck",
    "unaware":"insensitive",
    "debilitated":"invalid",
    "hindered":"slow",
    "defenseless":"defenseless",
    "transformed":"transformed",
    "vulnerable":"vulnerability",
    "staggered":"chanceling",
    "enthralled":"enthralled",
    "compelled":"eye",
    "exhausted":"exhausted",
    "bound":"tied",
    "dying":"dying",
    "incapacitated":"neutralized",
    "surprised":"surprised",
    "weakened":"downgrade",
    "prone":"prone",
    "blind":"blind",
    "asleep":"sleep",
    "restrained":"restrain",
    "paralyzed":"paralysis",
    "deaf":"deaf",
    "stunned":"stun"
  };

  const conditionsVFId = {
    "contrôlé":"controlled",
    "diminué":"decreased",
    "fatigué":"tired",
    "handicapé":"disabled",
    "hébété":"dazed",
    "immobilisé":"stuck",
    "insensible":"insensitive",
    "invalide":"invalid",
    "ralenti":"slow",
    "sans défense":"defenseless",
    "transformé":"transformed",
    "vulnérable":"vulnerability",
    "chancelant":"chanceling",
    "envoûté":"enthralled",
    "influencé":"eye",
    "épuisé":"exhausted",
    "ligoté":"tied",
    "mourant":"dying",
    "neutralisé":"neutralized",
    "surpris":"surprised",
    "affaibli":"downgrade",
    "à terre":"prone",
    "aveugle":"blind",
    "endormi":"sleep",
    "entravé":"restrain",
    "paralysé":"paralysis",
    "sourd":"deaf",
    "étourdi":"stun"
  };

  const resistVO = {
    "dodge":"esquive",
    "parry":"parade",
    "fortitude":"vigueur",
    "toughness":"robustesse",
    "will":"volonte",
  };

  const resistVF = {
    "esquive":"esquive",
    "parade":"parade",
    "vigueur":"vigueur",
    "robustesse":"robustesse",
    "volonté":"volonte",
  };

  if(actorType === 'personnage') {
    for(let skill of skills) {
      const skillName = skill.name.split(':')[0];
      const search = Object.keys(skillsTRA).reduce((a, b) => {
        return skillName.includes(b) ? b : a;
      }, "");
      const label = skillsTRA[search];

      if(label &&(label.includes('expertise') || label.includes('combatcontact') || label.includes('combatdistance'))) {
        const length = Object.keys(listSkill[label]).length;
        let lastLabel = skill.name.replace(`${skill.name.split(":")[0]}: `, '');
        if(label.includes('expertise')) {
          const searchcar = Object.keys(attributsShort).reduce((a, b) => {
            return skillName.includes(b) ? b : a;
          }, "INT");
          const car = attributsShort[searchcar];

          listSkill[label][length] = {
            "label":lastLabel,
            "total":0,
            "carac":0,
            "rang":Number(skill.cost.value)*2,
            "autre":0,
            "carCanChange":true,
            "car":car,
          }
        } else {
          const lengthAttack = Object.keys(listAttack).length;
          let randSkill = foundry.utils.randomID();
          let randAtk = foundry.utils.randomID();
          let lowercase = label.toLowerCase();
          let isDmg = true;
          let isAffliction = false;
          let save = 'robustesse';
          let basedef = 15;

          if(lowercase.includes('damage') || lowercase.includes('degats')) isDmg = true;
          if(lowercase.includes('affliction')) isAffliction = true;

          if(isAffliction && !isDmg) save = 'volonte';

          if(save !== 'robustesse') basedef = 10;

          listSkill[label][length] = {
            _id:randSkill,
            label:lastLabel,
            total:0,
            carac:0,
            rang:Number(skill.cost.value)*2,
            autre:0,
            idAtt:randAtk,
          }

          listAttack[lengthAttack] = foundry.utils.mergeObject(foundry.utils.deepClone(CONFIG.MM3.StdAtk), {
            _id:randAtk,
            links:{
              skill:randSkill,
            },
            save:{
              dmg:{
                type:save,
                defense:basedef,
              },
              other:{
                type:save,
                defense:basedef,
              },
            },
            type:label,
            label:lastLabel,
            effet:DCAttacks?.[lastLabel] ?? undefined !== undefined ? DCAttacks[lastLabel] : 0,
            critique:20,
            text:"",
            isDmg:isDmg,
            isAffliction:isAffliction,
          });

          alreadyAddAttack.push(lastLabel);
        }
      } else {
        if(label)
        update[`system.competence.${label}.rang`] = Number(skill.cost.value)*2;
      }
    }
  }

  if(attacks !== null) {
    if(Array.isArray(attacks)) {
      for(let att of attacks) {
        if(powerNames.includes(att.name)){
          const firstName = att.name.split(":")[0];
          const lastname = att.name.replace(`${firstName}: `, '');

          if(!alreadyAddAttack.includes(firstName)) {
            const lengthAttack = Object.keys(listAttack).length;
            let randAtk = foundry.utils.randomID();
            let isDmg = false;
            let isAffliction = false;
            let lowercase = `${att.name} ${att.effectType ?? ''}`.toLowerCase();
            let pwrData = powerDetails[att.name];
            let afflictionechec = [];
            let save = 'robustesse';
            let saveAffliction = 'volonte';
            let basedef = 15;

            if(lowercase.includes('damage') || lowercase.includes('degats')) isDmg = true;
            if(lowercase.includes('affliction')) isAffliction = true;

            if(isAffliction && !isDmg) save = 'volonte';

            if(isAffliction && (pwrData?._id ?? '') !== '') {
              const elements = pwrData?.elements ?? null;

              if(elements !== null) {
                const element = elements?.element ?? null;

                if(element !== null) {
                  let first = undefined;
                  let second = undefined;
                  let three = undefined;
                  let resist = undefined;

                  if(Array.isArray(element)) {
                    first = element?.find(f => f.name.includes('1st degree')) ?? undefined;
                    second = element?.find(f => f.name.includes('2nd degree')) ?? undefined;
                    three = element?.find(f => f.name.includes('3rd degree')) ?? undefined;
                    resist = element?.find(f => f.name.includes('Resisted by')) ?? undefined;
                  } else {
                    let toArray = Object.values(element);

                    first = toArray?.find(f => f.includes('1st degree')) ?? undefined;
                    second = toArray?.find(f => f.includes('2nd degree')) ?? undefined;
                    three = toArray?.find(f => f.includes('3rd degree')) ?? undefined;
                    resist = toArray?.find(f => f.includes('Resisted by')) ?? undefined;
                  }

                  let fInfo = first?.info ?? null;
                  let sInfo = second?.info ?? null;
                  let tInfo = three?.info ?? null;
                  let rInfo = resist?.info ?? null;
                  let split;
                  let condition;
                  let resistvs;

                  if(fInfo !== null) {
                    split = fInfo.split(',');

                    for(let s of split) {
                      condition = conditionsVOId[s.toLowerCase()];

                      if(condition === undefined) condition = conditionsVFId[s.toLowerCase()];
                      if(condition !== undefined) condition = getStatusData(condition)?.statuses;

                      if(condition !== undefined) afflictionechec.push({
                        value:0,
                        status:condition
                      });
                      else afflictionechec.push({
                        value:0,
                        status:[]
                      });
                    }
                  }

                  if(sInfo !== null) {
                    split = sInfo.split(',');

                    for(let s of split) {
                      condition = conditionsVOId[s.toLowerCase()];

                      if(condition === undefined) condition = conditionsVFId[s.toLowerCase()];
                      if(condition !== undefined) condition = getStatusData(condition)?.statuses;

                      if(condition !== undefined) afflictionechec.push({
                        value:0,
                        status:condition
                      });
                      else afflictionechec.push({
                        value:0,
                        status:afflictionechec[afflictionechec.length - 1].status
                      });
                    }
                  }

                  if(tInfo !== null) {
                    split = tInfo.split(',');

                    for(let s of split) {
                      condition = conditionsVOId[s.toLowerCase()];

                      if(condition === undefined) condition = conditionsVFId[s.toLowerCase()];
                      if(condition !== undefined) condition = getStatusData(condition)?.statuses;

                      if(condition !== undefined) afflictionechec.push({
                        value:0,
                        status:condition
                      },
                      {
                        value:0,
                        status:condition
                      });
                      else afflictionechec.push({
                        value:0,
                        status:afflictionechec[afflictionechec.length - 1].status
                      },
                      {
                        value:0,
                        status:afflictionechec[afflictionechec.length - 1].status
                      });
                    }
                  }

                  afflictionechec.push({
                    value:0,
                    status:afflictionechec[afflictionechec.length - 1].status
                  },
                  {
                    value:0,
                    status:afflictionechec[afflictionechec.length - 1].status
                  });

                  if(rInfo !== null) {
                    resistvs = resistVO[rInfo.toLowerCase()];

                    if(resistvs === undefined) resistvs = resistVF[rInfo.toLowerCase()];
                    if(resistvs !== undefined && isAffliction && isDmg) saveAffliction = resistvs;
                    else if(resistvs !== undefined && isAffliction && !isDmg) save = resistvs;
                  }
                }
              }
            }

            if(save !== 'robustesse') basedef = 10;

            listAttack[lengthAttack] = foundry.utils.mergeObject(foundry.utils.deepClone(CONFIG.MM3.StdAtk), {
              _id:randAtk,
              links:{
                pwr:pwrData?._id ?? '',
              },
              save:{
                dmg:{
                  type:save,
                  defense:basedef,
                },
                affliction:{
                  type:saveAffliction,
                },
                other:{
                  type:save,
                  defense:basedef,
                },
              },
              repeat:{
                affliction:afflictionechec,
              },
              label:firstName,
              attaque:Number(att.attack),
              effet:numeroOu(powerDetails[att.name]?.ranks, efeitoImportado(att, basedef)),
              critique:numeroOu(att.crit, 20),
              text:lastname,
              isDmg:isDmg,
              isAffliction:isAffliction,
            });
          }
        } else {
          if(!alreadyAddAttack.includes(att.name)) {
            const firstName = att.name.split(":")[0];
            const lastname = att.name.replace(`${firstName}: `, '');
            const lengthAttack = Object.keys(listAttack).length;
            let randAtk = foundry.utils.randomID();
            let isDmg = false;
            let isAffliction = false;
            let lowercase = `${att.name} ${att.effectType ?? ''}`.toLowerCase();
            let save = 'robustesse';
            let saveAffliction = 'volonte';
            let basedef = 15;

            if(lowercase.includes('damage') || lowercase.includes('degats')) isDmg = true;
            if(lowercase.includes('affliction')) isAffliction = true;

            if(isAffliction && !isDmg) save = 'volonte';

            if(save !== 'robustesse') basedef = 10;

            listAttack[lengthAttack] = foundry.utils.mergeObject(foundry.utils.deepClone(CONFIG.MM3.StdAtk), {
              _id:randAtk,
              save:{
                dmg:{
                  type:save,
                  defense:basedef,
                },
                affliction:{
                  type:saveAffliction,
                },
                other:{
                  type:save,
                  defense:basedef,
                },
              },
              label:firstName,
              attaque:Number(att.attack),
              effet:efeitoImportado(att, basedef),
              critique:numeroOu(att.crit, 20),
              text:lastname,
              isDmg:isDmg,
              isAffliction:isAffliction,
            });
          }
        }
      }
    } else {
      if(powerNames.includes(attacks.name)){
        const firstName = attacks.name.split(":")[0];
        const lastname = attacks.name.replace(`${firstName}: `, '');

        if(!alreadyAddAttack.includes(firstName)) {
          const lengthAttack = Object.keys(listAttack).length;
          let randAtk = foundry.utils.randomID();
          let isDmg = false;
          let isAffliction = false;
          let lowercase = `${attacks.name} ${attacks.effectType ?? ''}`.toLowerCase();
          let pwrData = powerDetails[att.name];
          let afflictionechec = [];
          let save = 'robustesse';
          let saveAffliction = 'volonte';
          let basedef = 15;

          if(lowercase.includes('damage') || lowercase.includes('degats')) isDmg = true;
          if(lowercase.includes('affliction')) isAffliction = true;

          if(isAffliction && !isDmg) save = 'volonte';

          if(isAffliction && (pwrData?._id ?? '') !== '') {
            const elements = pwrData?.elements ?? null;

            if(elements !== null) {
              const element = elements?.element ?? null;

              if(element !== null) {
                let first = element.find(f => f.name.includes('1st degree'));
                let second = element.find(f => f.name.includes('2nd degree'));
                let three = element.find(f => f.name.includes('3rd degree'));
                let resist = element.find(f => f.name.includes('Resisted by'));
                let fInfo = first?.info ?? null;
                let sInfo = second?.info ?? null;
                let tInfo = three?.info ?? null;
                let rInfo = resist?.info ?? null;
                let split;
                let condition;
                let resistvs;

                if(fInfo !== null) {
                  split = fInfo.split(',');

                  for(let s of split) {
                    condition = conditionsVOId[s.toLowerCase()];

                    if(condition === undefined) condition = conditionsVFId[s.toLowerCase()];
                    if(condition !== undefined) condition = getStatusData(condition);

                    if(condition !== undefined) afflictionechec.push({
                      value:0,
                      status:condition,
                    });
                    else afflictionechec.push({
                      value:0,
                      status:[],
                    });
                  }
                }

                if(sInfo !== null) {
                  split = sInfo.split(',');

                  for(let s of split) {
                    condition = conditionsVOId[s.toLowerCase()];

                    if(condition === undefined) condition = conditionsVFId[s.toLowerCase()];
                    if(condition !== undefined) condition = getStatusData(condition);

                    if(condition !== undefined) afflictionechec.push({
                      value:0,
                      status:condition,
                    });
                    else afflictionechec.push({
                      value:0,
                      status:[],
                    });
                  }
                }

                if(tInfo !== null) {
                  split = tInfo.split(',');

                  for(let s of split) {
                    condition = conditionsVOId[s.toLowerCase()];

                    if(condition === undefined) condition = conditionsVFId[s.toLowerCase()];
                    if(condition !== undefined) condition = getStatusData(condition);

                    if(condition !== undefined) afflictionechec.push({
                      value:0,
                      status:condition,
                    });
                    else afflictionechec.push({
                      value:0,
                      status:[],
                    });
                  }
                }

                afflictionechec.push({
                  value:0,
                  status:[],
                });

                if(rInfo !== null) {
                  resistvs = resistVO[rInfo.toLowerCase()];

                  if(resistvs === undefined) resistvs = resistVF[rInfo.toLowerCase()];
                  if(resistvs !== undefined && isAffliction && isDmg) saveAffliction = resistvs;
                  else if(resistvs !== undefined && isAffliction && !isDmg) save = resistvs;
                }
              }
            }
          }

          if(save !== 'robustesse') basedef = 10;

          listAttack[lengthAttack] = foundry.utils.mergeObject(foundry.utils.deepClone(CONFIG.MM3.StdAtk), {
            _id:randAtk,
            type:'combatcontact',
            links:{
              pwr:powerDetails[att.name]?._id ?? '',
            },
            save:{
              dmg:{
                type:save,
                defense:basedef,
              },
              affliction:{
                type:saveAffliction,
              },
              other:{
                type:save,
                defense:basedef,
              },
            },
            label:firstName,
            attaque:Number(attacks.attack),
            effet:numeroOu(powerDetails[attacks.name]?.ranks, efeitoImportado(attacks, basedef)),
            critique:numeroOu(attacks.crit, 20),
            text:lastname,
            isDmg:isDmg,
            isAffliction:isAffliction,
          });
        }
      } else {
        if(!alreadyAddAttack.includes(attacks.name)) {
          const firstName = attacks.name.split(":")[0];
          const lastname = attacks.name.replace(`${firstName}: `, '');
          const lengthAttack = Object.keys(listAttack).length;
          let randAtk = foundry.utils.randomID();
          let isDmg = false;
          let isAffliction = false;
          let lowercase = `${attacks.name} ${attacks.effectType ?? ''}`.toLowerCase();
          let save = 'robustesse';
          let saveAffliction = 'volonte';
          let basedef = 15;

          if(lowercase.includes('damage') || lowercase.includes('degats')) isDmg = true;
          if(lowercase.includes('affliction')) isAffliction = true;

          if(isAffliction && !isDmg) save = 'volonte';

          if(save !== 'robustesse') basedef = 10;


          listAttack[lengthAttack] = foundry.utils.mergeObject(foundry.utils.deepClone(CONFIG.MM3.StdAtk), {
            _id:randAtk,
            links:{
              pwr:powerDetails[att.name]?._id ?? '',
            },
            save:{
              dmg:{
                type:save,
                defense:basedef,
              },
              affliction:{
                type:saveAffliction,
              },
              other:{
                type:save,
                defense:basedef,
              },
            },
            label:firstName,
            attaque:Number(attacks.attack),
            effet:efeitoImportado(attacks, basedef),
            critique:numeroOu(attacks.crit, 20),
            text:lastname,
            isDmg:isDmg,
            isAffliction:isAffliction,
          });
        }
      }
    }
  }

  const mesures = game.settings.get("mutants-and-masterminds-3e", "measuresystem");
  if(!data.personal.charheight){
    data.personal.charheight = {text:"6'0\""};
    data.personal.charweight = {text:"200 lbs", value:"200"};
  }
  const height = data.personal.charheight.text;
  const heightParts = height.split("'");
  const feet = parseInt(heightParts[0]) * 0.3048;
  const inches = parseInt(heightParts[1]) * 0.0254;
  const heightInMeters = (feet + inches).toFixed(2);

  if(actorType === 'personnage') {
    update[`system.competence.combatcontact.list`] = listSkill.combatcontact;
    update[`system.competence.combatdistance.list`] = listSkill.combatdistance;
    update[`system.competence.expertise.list`] = listSkill.expertise;
    update[`system.complications`] = listCpc;
    update[`system.age`] = data.personal.age;
    update[`system.genre`] = data.personal.gender;
    update[`system.taille`] = mesures === 'metric' ? `${heightInMeters}m` : height;
    update[`system.poids`] = mesures === 'metric' ? `${Math.round(parseInt(data.personal.charweight.value)*0.4536)}kg` : data.personal.charweight.text;
    update[`system.historique`] = data.personal.description;
    update[`system.yeux`] = data.personal.eyes;
    update[`system.cheveux`] = data.personal.hair;
    update[`system.pp.base`] = Number(data.resources?.startingpp ?? 0);
    update[`system.puissance`] = Number(data.resources.currentpl);
    update[`system.initiative.base`] = Number(data.initiative.total)-agilite;
  } else {
    update[`system.initiative.base`] = Number(data.initiative.total);
    update[`system.description`] = data.personal.description;
  }

  if(actorType === 'vehicule' || actorType === 'qg') {
    update[`system.taille`] = tailleTRA[data.size.name];
    update[`system.cout.particularite`] = Number(data.resources.resource[3].spent)+Number(data.resources.resource[6].spent)+Number(data.resources.resource[7].spent);
  }

  update[`system.attaque`] = listAttack;
  update['name'] = data.name;

  await actor.update(update);
}

export async function processMinions(actor, data) {
  const minions = data?.minions?.character ?? false;

  if(minions !== false) {
    if(Array.isArray(minions)) {
      for(let m of minions) {
        const type = m.nature;

        if(type === 'vehicle' || type === 'headquarters') {
          const acType = type === 'vehicle' ? "vehicule" : "qg";

          let minion = await Actor.create({
            name: `temp`,
            type: acType,
            ownership:actor.ownership,
            folder:actor.folder
          });

          await processImport(minion, m, acType);
        }
      }
    } else {
      const type = minions.nature;

      if(type === 'vehicle' || type === 'headquarters') {
        const acType = type === 'vehicle' ? "vehicule" : "qg";

        let minion = await Actor.create({
          name: `temp`,
          type: acType,
          ownership:actor.ownership,
          folder:actor.folder
        });

        await processImport(minion, minions, acType);
      }
    }
  }
}

// Process each character's data and create a new actor
/**
 * Cria um personagem a partir dos dados importados. O ator nasce só de quem importa (o mestre) e só fica
 * no mundo se a importação for até o fim: antes, uma falha deixava um ator "temp" de que todos eram donos.
 */
export async function processCharacterData(characterData) {
  const actor = await Actor.create({name:"temp", type:"personnage"});

  try {
    await processImport(actor, characterData);
    await processMinions(actor, characterData);
    await actor.update({'prototypeToken.name':actor.name});
  } catch (erro) {
    await actor.delete();
    throw erro;
  }

  return actor;
}

export function getActor(item) {
  return item.actor;
}

export function costCalculate(ranks, cost) {
  let r = ranks ? ranks : 1;
  let c = cost ? cost : 1;

  const calc = Math.max(Math.floor(Number(r)/Number(c)), 1);
  const mod = Number(c)-(Number(r)*calc);

  return {
    parrang:calc,
    mod:mod,
  }
}

export function getDices() {
  const optDices = game.settings.get("mutants-and-masterminds-3e", "typeroll");

  let dices = '1D20';
  let formula = '1D20';
  let critique = '20';

  if(optDices === '3D20') {
    dices = '3D20dldh';
    formula = '3D20';
    critique = '20';
  } else if(optDices === '3D6') {
    dices = '3D6';
    formula = '3D6'
    critique = '18';
  }

  // `min`: o resultado do dado que é erro automático num ataque (o "1 natural"); `critique`: o acerto automático.
  return {dices:dices, formula:formula, critique:critique, min:optDices === '3D6' ? 3 : 1};
}

/**
 * Valor natural do dado de um teste: o d20, o d20 que fica dos 3D20 ou a soma dos 3D6, sem bônus nem ajustes.
 * Lido do próprio dado: subtrair os bônus do total contaria o modificador do Alt como parte do dado.
 */
export function dadoNatural(roll) {
  const termo = roll?.dice?.[0];

  return termo ? Number(termo.total) : NaN;
}

/**
 * Graus de um teste contra uma CD, pela tabela do Livro Base (p. 14): igualar a CD é um grau de sucesso e
 * cada 5 pontos acima somam outro; falhar por 1 a 5 é um grau de falha, por 6 a 10 são dois, e assim por diante.
 * Um 20 natural (`critico`) sobe o resultado em um passo, o que pode transformar a falha em sucesso.
 */
export function grausDoTeste(total, cd, {critico = false} = {}) {
  const margem = Number(total) - Number(cd);
  let sucesso = margem >= 0;
  let graus = sucesso ? Math.floor(margem / 5) + 1 : Math.ceil(-margem / 5);

  if(critico) {
    if(sucesso) graus += 1;
    else if(graus <= 1) { sucesso = true; graus = 1; }
    else graus -= 1;
  }

  return {sucesso, graus};
}

/**
 * Margem de crítico de um ataque, já no dado em uso: vazio ou inválido vale o padrão (só o resultado máximo),
 * e nunca passa do máximo do dado. Com 3D6 a margem acompanha o topo (20 vira 18, 19 vira 17).
 */
export function limiarDeCritico(valor, optDices = getDices()) {
  const topo = Number(optDices.critique) || 20;
  const bruto = Number(valor);

  if(!Number.isFinite(bruto) || bruto <= 0) return topo;

  return Math.min(Math.max(bruto - (20 - topo), optDices.min + 1), topo);
}

/**
 * Cria uma mensagem de chat respeitando a visibilidade escolhida pelo usuário
 * (pública, só para o mestre, às cegas...). A API mudou no Foundry v14.
 */
export async function createMessage(data) {
  if(typeof ChatMessage.applyMode === 'function') return ChatMessage.create(ChatMessage.applyMode(data));

  const rollMode = game.settings.get("core", "rollMode");

  return ChatMessage.create(ChatMessage.applyRollMode(data, rollMode), {rollMode:rollMode});
}

export function isStackedDmg() {
  return game.settings.get("mutants-and-masterminds-3e", "stackeddmg");
}

/**
 * Graduação e CD do salvamento de um ataque para um tipo de efeito ('dmg', 'affliction' ou 'other').
 * Com poder ou habilidade vinculados (e um único tipo de efeito) vale a graduação derivada do vínculo;
 * sem vínculo — ou quando o ataque causa dano e aflição ao mesmo tempo — vale a digitada na ficha.
 */
export function atkSave(atk, kind, strEffet = 0, {half = false} = {}) {
  const linked = (atk?.links?.pwr ?? '') !== '' || (atk?.links?.ability ?? '') !== '';
  const both = Boolean(atk?.isDmg) && Boolean(atk?.isAffliction);
  const save = atk?.save?.[kind] ?? {};
  const base = Number(save.defense ?? (kind === 'affliction' ? 10 : 15)) || 0;
  const eff = Number(strEffet ?? 0) || 0;

  let rank = (kind === 'other' || (linked && !both)) ? Number(atk?.effet ?? 0) : Number(save.effet ?? 0);
  if(!Number.isFinite(rank)) rank = 0;

  // Efeito que cresce com as lesões de quem ataca ou com um contador da Individualidade (escala do ataque).
  rank += Number(atk?.bonusEscala) || 0;

  return {
    rank:rank,
    // Esquiva bem-sucedida na área: metade da graduação, já com o ajuste das manobras.
    dc:half ? Math.max(Math.floor((rank + eff) / 2) + base, 1) : rank + eff + base,
    type:save.type ?? (kind === 'affliction' ? 'volonte' : 'robustesse'),
  };
}

/** Salvamentos que um ataque exige, já com rótulo e CD, para exibir no chat. */
export function atkSaves(atk, strEffet = 0) {
  const kinds = [];

  if(atk?.isDmg) kinds.push('dmg');
  if(atk?.isAffliction) kinds.push('affliction');
  if(kinds.length === 0) kinds.push('other');

  return kinds.map(kind => {
    const save = atkSave(atk, kind, strEffet);

    return {
      kind:kind,
      type:save.type,
      rank:save.rank,
      dc:save.dc,
      label:game.i18n.localize(CONFIG.MM3.defenses[save.type] ?? 'MM3.DEFENSE.Label'),
    };
  });
}

/** Graduação usada na CD de Esquiva de um efeito de área. */
function atkAreaRank(atk) {
  if(atk?.isDmg) return atkSave(atk, 'dmg').rank;
  if(atk?.isAffliction) return atkSave(atk, 'affliction').rank;
  return atkSave(atk, 'other').rank;
}

/** CD de Esquiva de um efeito de área (ou null se o ataque não é de área). */
export function areaInfo(atk, str = {}) {
  if(!(atk?.area?.has ?? false)) return null;

  return {
    dc:10+(parseInt(atk?.area?.esquive ?? 0) || 0)+atkAreaRank(atk)+(Number(str?.effet ?? 0) || 0),
  };
}

export function getFullCarac(carac){
    let result = "";

    switch(carac) {
      case 'for':
        result = 'force';
        break;

      case 'agi':
        result = 'agilite';
        break;

      case 'cbt':
        result = 'combativite';
        break;

      case 'sns':
        result = 'sensibilite';
        break;

      case 'end':
        result = 'endurance';
        break;

      case 'dex':
        result = 'dexterite';
        break;

      case 'int':
        result = 'intelligence';
        break;

      case 'prs':
        result = 'presence';
        break;
    }

    return result;
}

/**
 * Aplica tema, cor de destaque e fontes à janela (ou ao cartão de chat) que contém `html`.
 * As fontes escolhidas em Acessibilidade viram variáveis CSS em vez de estilos por elemento.
 */
export function accessibility(doc, html) {
  const root = html?.[0] ?? html;
  if(!root?.closest) return;

  const app = root.closest('.window-app');

  applyAppearance(app ?? root, doc, {theme:app !== null});

  // Com a fonte forçada pelo mundo, a escolha por ficha não se aplica.
  if(game.settings.get("mutants-and-masterminds-3e", "font") !== 'default') {
    root.querySelectorAll('.accessibilityFont').forEach(el => el.remove());
  }
}

export async function deletePrompt(actor, label) {
  return Dialog.confirm({
    title:game.i18n.localize("MM3.DIALOG.AskDelete"),
    content:`<p>${Handlebars.escapeExpression(label ?? '')}</p>`,
    render:html => applyAppearance(html.closest('.window-app'), actor),
    options:{
      classes:['dialog', 'mm3-dialog-delete', ...themeClasses()]
    }
  });
}

export function modPromptClasses(actor) {
  return ['dialog', 'mm3-dialog-mod', ...themeClasses()];
}

export function setCombinedEffects(token, statusId, active) {
  if(active) {
    const listStatusEffect = CONFIG.statusEffects;
    let statusEffect;

    for(let s of statusId) {
      statusEffect = listStatusEffect.find((se) => se.id === s);

      if(statusEffect !== undefined) {
        const changes = statusEffect.changes;

        if(changes !== undefined) {
          let effectData = [];

          for(let c of changes) {
            const idSE = c.key;
            const exist = token.statuses.has(idSE);
            const tSE = listStatusEffect.find((se) => se.id === idSE);

            if(!exist && tSE !== undefined) {
              const dChanges = tSE?.changes ?? false;

              let nEffect = {
                name: game.i18n.localize(tSE.label),
                label: game.i18n.localize(tSE.label),
                img: tSE.img,
                showIcon: CONST.ACTIVE_EFFECT_SHOW_ICON.ALWAYS,
                statuses:[idSE],
                origin:'status',
              };

              if(dChanges !== false) {
                nEffect['changes'] = dChanges;
              }

              effectData.push(nEffect);
            }
          }

          if(effectData.length !== 0) token.createEmbeddedDocuments("ActiveEffect", effectData);
        }
      }
    }
  }
}

/**
 * Pergunta a CD e/ou um modificador antes de rolar. Resolve `{dd, mod}`, ou `null` quando a pessoa cancela ou
 * fecha a janela: quem chama não rola nada nesse caso.
 */
export async function dialogAsk(data={}) {
  return new Promise((resolve) => {
    const askDD = data?.dd ?? false;
    const askMod = data?.mod ?? false;
    const askNiveauDialogOptions = {
      classes: ["dialog", "mm3-dialog", ...themeClasses()],
      width:420,
    };

    let title = '';
    let html = '';
    if(askDD) {
      title += game.i18n.localize("MM3.DIALOG.AskDD");
      html += `<span>${game.i18n.localize("MM3.DIALOG.DD")}</span><input type="number" class="dc" value="0" min="0"/>`;
    }
    if(askMod) {
      title += title !== '' ? ` / ${game.i18n.localize("MM3.DIALOG.TitleMod")}` : game.i18n.localize("MM3.DIALOG.TitleMod");
      // Sem mínimo: o ajuste pode ser uma penalidade.
      html += `<span>${game.i18n.localize("MM3.DIALOG.AskMod")}</span><input type="number" class="mod" value="0"/>`;
    }

    let resolvido = false;
    const responder = valor => {
      if(resolvido) return;
      resolvido = true;
      resolve(valor);
    };

    new Dialog({
      title: title,
      content: html,
      buttons: {
        button1: {
          label: game.i18n.localize("MM3.ROLL.Valider"),
          callback: async (dataHtml) => {
            const ddfind = dataHtml?.find('.dc')?.val() ?? 0;
            const modfind = dataHtml?.find('.mod')?.val() ?? 0;

            let result = {};
            if(askDD) result['dd'] = Number(ddfind) || 0;
            if(askMod) result['mod'] = Number(modfind) || 0;

            responder(result);
          },
          icon: `<i class="fas fa-check"></i>`
        },
        button2: {
          label: game.i18n.localize("MM3.ROLL.Annuler"),
          callback: async () => { responder(null); },
          icon: `<i class="fas fa-times"></i>`
        }
      },
      default: 'button1',
      close: () => responder(null),
    }, askNiveauDialogOptions).render(true);
  });
}

/**
 * Modificador pedido com Alt: o que veio pronto em `dataKey.mod` (quem rola contra vários alvos pergunta uma vez
 * só), ou o do diálogo. Devolve `null` se a pessoa cancelou.
 */
async function modificadorDoAlt(dataKey = {}) {
  if(Number.isFinite(dataKey?.mod)) return dataKey.mod;
  if(!(dataKey?.alt ?? false)) return 0;

  const ask = await dialogAsk({mod:true});

  return ask === null ? null : (ask?.mod ?? 0);
}

//ROLL STANDARD
export async function rollStd(actor, name, score, dataKey={}) {
  const optDices = getDices();
  const dicesBase = optDices.dices;
  const dicesFormula = optDices.formula;
  const shift = dataKey?.shift ?? false;
  const ruleDC = game.settings.get("mutants-and-masterminds-3e", "dcroll");
  const useShift = (ruleDC === "shift" && shift) || (ruleDC !== "shift" && !shift) ? true : false;
  const alt = dataKey?.alt ?? false;
  const total = Number(score) || 0;
  let dd = 0;
  let mod = 0;

  if(useShift || alt) {
    const ask = await dialogAsk({dd:useShift, mod:alt});
    if(ask === null) return;

    dd = ask?.dd ?? 0;
    mod = ask?.mod ?? 0;
  }

  const roll = new Roll(mod === 0 ? `${dicesBase} + ${total}` : `${dicesBase} + ${total} + ${mod}`);
  await roll.evaluate();

  const isCritique = dadoNatural(roll) >= Number(optDices.critique);
  const pRoll = {
    flavor:name === "" ? " - " : `${name}`,
    tooltip:await roll.getTooltip(),
    formula:mod === 0 ? `${dicesFormula} + ${total}` : `${dicesFormula} + ${total} + ${mod}`,
    result:roll.total,
    isCritique:isCritique,
  };

  // Com CD informada, o cartão mostra o veredito e os graus.
  if(useShift && dd > 0) {
    const teste = grausDoTeste(roll.total, dd, {critico:isCritique});

    Object.assign(pRoll, {
      vs:dd,
      isSuccess:teste.sucesso,
      hasMarge:true,
      resultMarge:teste.graus,
      successOrFail:teste.sucesso ? 'success' : 'fail',
    });
  }

  const rollMsgData = {
    user: game.user.id,
    speaker: {
      actor: actor?.id || null,
      token: actor?.token?.id || null,
      alias: actor?.name || null,
    },
    style: CONST.CHAT_MESSAGE_STYLES.OTHER,
    rolls:[roll],
    content: await renderTemplate('systems/mutants-and-masterminds-3e/templates/roll/std.html', pRoll),
    sound: CONFIG.sounds.dice
  };
  await createMessage(rollMsgData);
}

/* -------------------------------------------- */
/*  Alvos                                       */
/* -------------------------------------------- */

const SYS = 'mutants-and-masterminds-3e';

/** Token pelo id, na cena aberta ou em qualquer outra: o cartão pode ser de uma cena que já saiu da tela. */
export function tokenPorId(id) {
  if(!id) return null;

  const naTela = canvas?.scene?.tokens?.get(id);
  if(naTela) return naTela;

  for(const cena of game.scenes ?? []) {
    const token = cena.tokens.get(id);
    if(token) return token;
  }

  return null;
}

/** Valor de um salvamento do alvo, ou null quando ele não tem como rolar (veículo e QG só têm Resistência). */
export function salvamentoDoAlvo(actor, tipo) {
  const sys = actor?.system;
  if(!sys) return null;

  let valor;
  if(actor.type === 'vehicule') valor = tipo === 'robustesse' ? sys.caracteristique?.robustesse?.total : undefined;
  else if(actor.type === 'qg') valor = tipo === 'robustesse' ? sys.robustesse : undefined;
  else valor = sys.defense?.[tipo]?.total;

  if(valor === undefined || valor === null || !Number.isFinite(Number(valor))) return null;

  return Number(valor);
}

/** Classe de defesa do alvo contra um ataque que mira `tipo` (Aparar, Esquiva ou outra defesa). */
export function classeDeDefesa(actor, tipo) {
  const sys = actor?.system ?? {};
  const numero = (valor, padrao) => (Number.isFinite(Number(valor)) && valor !== null && valor !== undefined ? Number(valor) : padrao);

  // Veículo: 10 mais o modificador de defesa do tamanho. QG e outros alvos parados: 10.
  if(actor?.type === 'vehicule') return 10 + numero(sys.caracteristique?.defense?.total, 0);
  if(actor?.type !== 'personnage') return 10;
  if(tipo === 'parade') return numero(sys.ddparade, 10);
  if(tipo === 'robustesse' || tipo === 'vigueur' || tipo === 'volonte') return 10 + numero(sys.defense?.[tipo]?.total, 0);

  return numero(sys.ddesquive, 10);
}

/**
 * Resistência Impenetrável (p. 136): efeito com graduação até a metade da Impenetrável (arredondada para cima) não
 * tem efeito, a não ser pelo que o ataque tiver de Penetrante (p. 138): aí o alvo resiste contra essa graduação.
 * Devolve null quando não se aplica, {bloqueia:true} quando o efeito não passa, ou a CD reduzida ao Penetrante.
 */
export function checarImpenetravel(alvo, saveType, tipo, atk, cd) {
  const imp = Number(alvo?.system?.defense?.[saveType]?.impenetravel) || 0;

  if(imp <= 0 || !['dmg', 'affliction', 'other'].includes(tipo)) return null;

  const base = Number(atk?.save?.[tipo]?.defense ?? (tipo === 'dmg' ? 15 : 10)) || 0;
  const grad = (Number(cd) || 0) - base;

  if(grad > Math.ceil(imp / 2)) return null;

  const pen = Math.min(Number(atk?.penetrante) || 0, grad);

  if(pen <= 0) return {bloqueia:true, imp:imp, grad:grad};
  if(pen >= grad) return null;

  return {bloqueia:false, imp:imp, grad:grad, pen:pen, cd:base + pen};
}

/** O personagem é um capanga (Livro Base, p. 186)? */
export function ehCapanga(actor) {
  return Boolean(actor?.system?.capanga);
}

/** Ajustes de manobra que valem para um ataque: efeito sem teste de ataque só leva a linha "Condições" (p. 192). */
export function manobrasDoAtaque(actor, atk) {
  const str = actor?.system?.strategie ?? {};
  const semTeste = Boolean(atk?.settings?.noatk);

  return {
    attaque:Number(str.total?.attaque) || 0,
    effet:semTeste ? (Number(str.etats?.effet) || 0) : (Number(str.total?.effet) || 0),
  };
}

/** Cópia do ataque para o cartão, com o que o salvamento vai precisar: quem atacou e se a aflição é cumulativa. */
function congelarAtaque(actor, atk) {
  const copia = foundry.utils.deepClone(atk ?? {});

  // Valores derivados entram por nome: uma propriedade definida fora da fonte não passa pelo JSON.
  copia.effet = Number(atk?.effet) || 0;
  copia.attaque = Number(atk?.attaque) || 0;
  copia.bonusEscala = Number(atk?.bonusEscala) || 0;
  copia.atacante = actor?.id ?? '';
  if(ehCumulativa(actor, atk)) copia.cumulativa = true;

  return copia;
}

/**
 * Botões de salvamento de um ataque contra um alvo: um por efeito (dano, aflição, ou o efeito "outro").
 * Só entram os salvamentos que o alvo consegue rolar. `half` é a metade da graduação (Esquiva na área).
 */
function botoesDeSalvamento(atk, alvoId, alvo, strEffet, {half = false} = {}) {
  const tipos = [];

  if(atk?.isDmg) tipos.push('dmg');
  if(atk?.isAffliction) tipos.push('affliction');
  if(tipos.length === 0) tipos.push('other');

  return tipos.map(kind => {
    const save = atkSave(atk, kind, strEffet, {half});

    return {typeAtk:kind, target:alvoId, saveType:save.type, vs:save.dc};
  }).filter(b => !alvo || salvamentoDoAlvo(alvo, b.saveType) !== null);
}

/** Botão da Esquiva de um efeito de área, ou null se o alvo não tem Esquiva (aí o efeito vem cheio). */
function botaoDeArea(atk, alvoId, alvo, strEffet) {
  if(salvamentoDoAlvo(alvo, 'esquive') === null) return null;

  return {typeAtk:'area', target:alvoId, saveType:'esquive', vs:areaInfo(atk, {effet:strEffet}).dc};
}

/* -------------------------------------------- */
/*  Condições com prazo e aflições              */
/* -------------------------------------------- */

/** Identifica uma aflição no alvo: quem atacou e com qual ataque. */
function chaveDaAflicao(atk) {
  return `${atk?.atacante || 'x'}-${atk?._id || atk?.label || 'atk'}`;
}

/** Efeitos do alvo que vieram dessa aflição. */
function efeitosDaAflicao(alvo, chave) {
  return (alvo?.effects ?? []).filter(e => e.flags?.[SYS]?.aflicao?.chave === chave);
}

/** Tira do alvo as condições de uma aflição (menos as de `manter`). */
export async function encerrarAflicao(alvo, chave, {manter = []} = {}) {
  if(!alvo || !chave) return;

  const ids = efeitosDaAflicao(alvo, chave)
    .filter(e => ![...e.statuses].some(s => manter.includes(s)))
    .map(e => e.id);

  if(ids.length) await alvo.deleteEmbeddedDocuments('ActiveEffect', ids);
}

/**
 * Prazo de "até o fim do próximo turno" do alvo. Se o turno em andamento é o dele, o fim deste turno não conta:
 * `pular` diz quantos fins de turno deixar passar.
 */
function ateOFimDoProximoTurno(alvo) {
  const atual = game.combat?.started ? game.combat.combatant?.actor : null;

  return {quando:'fimDoTurno', pular:atual && atual === alvo ? 1 : 0};
}

/**
 * Consequências de falhar num salvamento de dano ou de aflição: as condições do grau, as lesões e as regras que
 * mexem no grau (capanga sofre o pior, abatido de novo vira o quarto grau, aflição cumulativa soma).
 * Devolve o grau aplicado, as notas para o cartão e o quanto de lesão ficou para o botão (dano letal ou não letal).
 */
async function aplicarFalha(alvo, tipo, atk, graus, {cd = 0} = {}) {
  const empilha = isStackedDmg();
  const linhas = atk?.repeat?.[tipo] ?? [];
  const notas = [];
  const efeitos = [];

  // Aflição: no máximo três graus, e nunca além da última linha que tem condição.
  const comCondicao = linhas.reduce((n, l, i) => ((l?.status ?? []).length ? i + 1 : n), 0);
  const teto = tipo === 'affliction' ? Math.min(comCondicao || linhas.length || 3, 3) : (linhas.length || 4);
  const chave = chaveDaAflicao(atk);
  // O grau que a rolagem deu (o cartão mostra este) e o grau que vale depois das regras abaixo.
  const rolado = Math.min(Math.max(Number(graus) || 1, 1), teto);
  let grau = Math.max(Number(graus) || 1, 1);

  if(ehCapanga(alvo)) {
    grau = teto;
    notas.push(game.i18n.localize('MM3.SALV.Capanga'));
  } else if(tipo === 'affliction' && atk?.cumulativa) {
    // Cumulativa: os graus de falha somam aos que essa mesma aflição já deixou no alvo.
    const antes = Math.max(0, ...efeitosDaAflicao(alvo, chave).map(e => Number(e.flags[SYS].aflicao.grau) || 0));

    if(antes > 0) {
      grau = antes + grau;
      notas.push(game.i18n.format('MM3.AFLICAO.Cumulativa', {n:Math.min(grau, teto)}));
    }
  }

  grau = Math.min(grau, teto);

  // Abatido de novo: aplica o quarto grau do dano (p. 183).
  if(tipo === 'dmg' && grau < teto && (linhas[grau - 1]?.status ?? []).includes('chanceling') && alvo.statuses?.has('chanceling')) {
    grau = teto;
    notas.push(game.i18n.localize('MM3.SALV.AbatidoDeNovo'));
  }

  const linha = linhas[grau - 1] ?? {};
  const status = linha.status ?? [];
  const valor = empilha
    ? linhas.slice(0, grau).reduce((s, l) => s + (Number(l?.value) || 0), 0)
    : (Number(linha.value) || 0);

  // Incapacitado que falha de novo contra dano: pela regra passa a moribundo. Fica o aviso; a decisão é do mestre.
  if(tipo === 'dmg' && alvo.statuses?.has('neutralized') && !alvo.statuses?.has('dying')) {
    notas.push(game.i18n.localize('MM3.SALV.JaIncapacitado'));
  }

  let registro = {};
  let recuperaNoTurno = false;

  if(tipo === 'affliction') {
    // As condições do grau novo substituem as do grau anterior dessa mesma aflição.
    await encerrarAflicao(alvo, chave, {manter:status});

    // Resistida por Esquiva, a recuperação é por Fortitude ou Vontade (p. 95). "none": não há teste de fim de
    // turno (agarrões e amarras, de que se escapa de outro jeito; efeitos mantidos por concentração de quem atacou).
    const salv = atk?.save?.affliction ?? {};
    const recupera = salv.recup || (salv.type === 'esquive' ? 'vigueur' : (salv.type ?? 'volonte'));

    recuperaNoTurno = recupera !== 'none' && grau <= 2;

    registro = {aflicao:{chave, ataque:atk?.label ?? '', atacante:atk?.atacante ?? '', grau, cd:Number(cd) || 0, salvamento:recupera}};

    for(const e of efeitosDaAflicao(alvo, chave)) await e.update({[`flags.${SYS}.aflicao`]:registro.aflicao});
  }

  const novos = [];

  for(const s of status) {
    const dados = await setStatus(alvo, s, false);

    efeitos.push(nomeDaCondicao(s));
    if(!dados) continue;

    const marcas = {...registro};

    // Tonto do dano dura até o fim do próximo turno do alvo (p. 183).
    if(tipo === 'dmg' && s === 'dazed') marcas.expira = ateOFimDoProximoTurno(alvo);

    if(!foundry.utils.isEmpty(marcas)) dados.flags = {[SYS]:marcas};
    novos.push(dados);
  }

  // Já estava tonto por dano: o prazo recomeça.
  if(tipo === 'dmg' && status.includes('dazed')) {
    const tonto = alvo.effects.find(e => e.statuses.has('dazed') && e.flags?.[SYS]?.expira);

    if(tonto) await tonto.update({[`flags.${SYS}.expira`]:ateOFimDoProximoTurno(alvo)});
    notas.push(game.i18n.localize('MM3.SALV.TontoAteFim'));
  }

  if(novos.length > 0) await alvo.createEmbeddedDocuments('ActiveEffect', novos);

  if(tipo === 'affliction' && status.length > 0 && atk?.save?.affliction?.recup !== 'none') {
    notas.push(game.i18n.localize(recuperaNoTurno ? 'MM3.SALV.RecuperaNoTurno' : 'MM3.SALV.RecuperaDepois'));
  }

  let incremento = 0;

  if(valor > 0 && alvo.system?.blessure !== undefined) {
    // Com dano acumulado, quem escolhe letal ou não letal é o botão do cartão.
    if(empilha) incremento = valor;
    else {
      await alvo.update({'system.blessure':(Number(alvo.system.blessure) || 0) + valor});
      notas.push(game.i18n.format('MM3.SALV.Lesao', {n:valor}));
    }
  }

  return {grau, rolado, notas, efeitos, incremento};
}

/* -------------------------------------------- */
/*  Rolagens                                    */
/* -------------------------------------------- */

//ROLL VS DD
export async function rollVs(actor, name, score, vs, data={}, dataKey={}) {
  const optDices = getDices();
  const mod = await modificadorDoAlt(dataKey);
  if(mod === null) return false;

  const base = Number(score) || 0;
  const cd = Number(vs) || 0;
  const save = new Roll(mod === 0 ? `${optDices.dices} + ${base}` : `${optDices.dices} + ${base} + ${mod}`);
  await save.evaluate();

  const typeAtk = data?.typeAtk ?? false;
  const dataAtk = data?.atk ?? {};
  const dataStr = data?.str ?? {};
  const token = data?.tkn ?? null;
  const alvo = token?.actor ?? actor;
  const isCritique = dadoNatural(save) >= Number(optDices.critique);
  const teste = grausDoTeste(save.total, cd, {critico:isCritique});
  const isSuccess = teste.sucesso;
  const notas = [];
  const flags = {};
  let marge = isSuccess ? false : teste.graus;

  const pRollSave = {
    flavor:name === "" ? " - " : `${name}`,
    tooltip:await save.getTooltip(),
    formula:mod === 0 ? `${optDices.formula} + ${base}` : `${optDices.formula} + ${base} + ${mod}`,
    result:save.total,
    isCritique:isCritique,
    vs:cd,
    isSuccess:isSuccess,
    hasMarge:!isSuccess,
    resultMarge:marge,
    successOrFail:'fail',
  };

  if(typeAtk === 'area') {
    // Esquiva na área: passou, o efeito vem pela metade; falhou, vem cheio.
    pRollSave.btn = botoesDeSalvamento(dataAtk, token?.id, alvo, dataStr.effet, {half:isSuccess});
    pRollSave.dataAtk = JSON.stringify(dataAtk);
    pRollSave.dataStr = JSON.stringify(dataStr);
  } else if(typeAtk === 'recuperar') {
    // Teste do fim do turno para se livrar de uma aflição.
    if(isSuccess) await encerrarAflicao(alvo, dataAtk?.chave);
    notas.push(game.i18n.localize(isSuccess ? 'MM3.AFLICAO.Livre' : 'MM3.AFLICAO.Continua'));
  } else if((typeAtk === 'dmg' || typeAtk === 'affliction') && !isSuccess && alvo) {
    const falha = await aplicarFalha(alvo, typeAtk, dataAtk, marge, {cd});

    // O cartão mostra o grau da rolagem; quando a regra leva a outro (cumulativa, capanga, abatido de novo),
    // a nota diz qual e por quê.
    marge = falha.rolado;
    pRollSave.resultMarge = marge;
    if(falha.efeitos.length > 0) notas.unshift(falha.efeitos.join(', '));
    notas.push(...falha.notas);

    if(falha.incremento > 0 && token) {
      flags[SYS] = {blessures:true, incremento:falha.incremento};
      pRollSave.specialBtn = [
        {type:'NL', label:game.i18n.localize("MM3.DegatsNL"), tgt:token.id},
        {type:'L', label:game.i18n.localize("MM3.DegatsL"), tgt:token.id},
      ];
    }
  }

  if(notas.length > 0) pRollSave.text = notas.join(' · ');

  const saveMsgData = {
    speaker: {
      actor: actor?.id || null,
      token: token?.id ?? actor?.token?.id ?? null,
      alias: token?.name ?? actor?.name ?? null,
    },
    style: CONST.CHAT_MESSAGE_STYLES.ROLL,
    rolls:[save],
    content: await renderTemplate('systems/mutants-and-masterminds-3e/templates/roll/std.html', pRollSave),
    sound: CONFIG.sounds.dice,
    flags: flags,
  };
  await createMessage(saveMsgData);

  return true;
}

//ROLL ATTAQUE AVEC CIBLE
export async function rollAtkTgt(actor, name, score, data, tgt, dataKey={}) {
  if(tgt === undefined) return;

  const token = tokenPorId(tgt);
  const alvo = token?.actor ?? null;

  if(!alvo) {
    ui.notifications.warn(game.i18n.localize('MM3.SALV.SemAlvo'));
    return;
  }

  const mod = await modificadorDoAlt(dataKey);
  if(mod === null) return;

  const optDices = getDices();
  const dataCbt = congelarAtaque(actor, data.attaque);
  const dataStr = data.strategie ?? {};
  const total = Number(score) || 0;
  const strAtk = Number(dataStr.attaque) || 0;
  const partes = [total, strAtk, ...(mod === 0 ? [] : [mod])];
  const roll = new Roll([optDices.dices, ...partes].join(' + '));
  await roll.evaluate();

  const formula = [optDices.formula, ...partes].join(' + ');
  const natural = dadoNatural(roll);
  const noCrit = Boolean(dataCbt?.settings?.nocrit);
  const isArea = dataCbt?.area?.has ?? false;
  const defpassive = dataCbt?.save?.passive?.type ?? 'parade';
  const ddDefense = classeDeDefesa(alvo, defpassive);
  const rotulos = {
    parade:"MM3.DEFENSE.DDParade",
    robustesse:"MM3.DEFENSE.Robustesse",
    vigueur:"MM3.DEFENSE.Vigueur",
    volonte:"MM3.DEFENSE.Volonte",
  };
  const traType = game.i18n.localize(rotulos[defpassive] ?? "MM3.DEFENSE.DDEsquive");

  // 20 natural sempre acerta e 1 natural sempre erra. Só é crítico o ataque que acertaria de qualquer jeito
  // (p. 183), e capanga não faz crítico em quem não é capanga (p. 186).
  const supera = roll.total >= ddDefense;
  const hit = natural > optDices.min && (supera || natural >= Number(optDices.critique));
  const podeCritico = !noCrit && !(ehCapanga(actor) && !ehCapanga(alvo));
  const crit = hit && supera && podeCritico && natural >= limiarDeCritico(dataCbt.critique, optDices);
  const result = {hit, crit};
  let pRoll = {};

  if(hit) {
    const dSuccess = supera ? grausDoTeste(roll.total, ddDefense).graus : 1;
    const area = isArea ? botaoDeArea(dataCbt, tgt, alvo, dataStr.effet) : null;
    const btn = area ? [area] : botoesDeSalvamento(dataCbt, tgt, alvo, dataStr.effet);

    // Crítico: +5 na CD do efeito. Multiataque: +2 com dois graus de sucesso, +5 com três ou mais.
    const extraCD = bonusDeAcerto(actor, dataCbt, {crit:crit, graus:dSuccess, area:isArea});
    if(extraCD.bonus) {
      for(const b of btn) if(b.typeAtk !== 'area') b.vs = Number(b.vs) + extraCD.bonus;
    }

    pRoll = {
      flavor:name === "" ? " - " : `${name}${extraCD.nota ? ` · ${extraCD.nota}` : ''}`,
      tooltip:await roll.getTooltip(),
      formula:formula,
      result:roll.total,
      isCombat:true,
      isSuccess:true,
      defense:ddDefense,
      isCritique:crit,
      degreSuccess:dSuccess,
      type:traType,
      text:dataCbt.text,
      tgtName:token.name,
      dataAtk:JSON.stringify(dataCbt),
      dataStr:JSON.stringify(dataStr),
      btn:btn,
    };
  } else {
    pRoll = {
      flavor:`${name}`,
      tooltip:await roll.getTooltip(),
      formula:formula,
      result:roll.total,
      isCombat:true,
      isSuccess:false,
      defense:ddDefense,
      type:traType,
      text:dataCbt.text,
      tgtName:token.name,
    };
  }

  const rollMsgData = {
    user: game.user.id,
    speaker: {
      actor: actor?.id || null,
      token: actor?.token?.id || null,
      alias: actor?.name || null,
    },
    style: CONST.CHAT_MESSAGE_STYLES.ROLL,
    rolls:[roll],
    content: await renderTemplate('systems/mutants-and-masterminds-3e/templates/roll/std.html', pRoll),
    sound: CONFIG.sounds.dice
  };
  await createMessage(rollMsgData);

  await aoUsarAtaque(actor, dataCbt);

  return result;
}

//ROLL AVEC CIBLE
export async function rollTgt(actor, name, data, tgt) {
  if(tgt === undefined) return;

  const token = tokenPorId(tgt);
  const alvo = token?.actor ?? null;

  if(!alvo) {
    ui.notifications.warn(game.i18n.localize('MM3.SALV.SemAlvo'));
    return;
  }

  const dataCbt = congelarAtaque(actor, data.attaque);
  const dataStr = data.strategie ?? {};

  // Efeito de área: primeiro a Esquiva (metade do efeito se passar); o salvamento vem depois dela.
  const area = (dataCbt?.area?.has ?? false) ? botaoDeArea(dataCbt, tgt, alvo, dataStr.effet) : null;
  const btn = area ? [area] : botoesDeSalvamento(dataCbt, tgt, alvo, dataStr.effet);

  const pRoll = {
    flavor:name === "" ? " - " : `${name}`,
    isCombat:true,
    isSuccess:true,
    text:dataCbt.text,
    tgtName:token.name,
    dataAtk:JSON.stringify(dataCbt),
    dataStr:JSON.stringify(dataStr),
    btn:btn
  };

  const rollMsgData = {
    user: game.user.id,
    speaker: {
      actor: actor?.id || null,
      token: actor?.token?.id || null,
      alias: actor?.name || null,
    },
    style: CONST.CHAT_MESSAGE_STYLES.ROLL,
    content: await renderTemplate('systems/mutants-and-masterminds-3e/templates/roll/std.html', pRoll),
    sound: CONFIG.sounds.dice
  };

  await createMessage(rollMsgData);
}

//ROLL SANS JET D'ATTAQUE
export async function rollWAtk(actor, name, data) {
  const dataCbt = data.attaque;
  const dataStr = data.strategie ?? {};

  const saves = atkSaves(dataCbt, dataStr.effet);
  const pRoll = {
    flavor:name === "" ? " - " : `${name}`,
    effet:saves.map(save => save.dc).join(' / '),
    saves:saves,
    area:areaInfo(dataCbt, dataStr),
    text:dataCbt.text
  };

  const rollMsgData = {
    user: game.user.id,
    speaker: {
      actor: actor?.id || null,
      token: actor?.token?.id || null,
      alias: actor?.name || null,
    },
    style: CONST.CHAT_MESSAGE_STYLES.ROLL,
    content: await renderTemplate('systems/mutants-and-masterminds-3e/templates/roll/std.html', pRoll),
    sound: CONFIG.sounds.dice
  };

  await createMessage(rollMsgData);
}

//ROLL ATTAQUE
export async function rollAtk(actor, name, score, data, dataKey={}) {
  const mod = await modificadorDoAlt(dataKey);
  if(mod === null) return;

  const optDices = getDices();
  const dataCbt = data.attaque;
  const dataStr = data.strategie ?? {};
  const noCrit = dataCbt?.settings?.nocrit ? true : false;
  const total = Number(score) || 0;
  const partes = [total, Number(dataStr.attaque) || 0, ...(mod === 0 ? [] : [mod])];
  const roll = new Roll([optDices.dices, ...partes].join(' + '));
  await roll.evaluate();

  const saves = atkSaves(dataCbt, dataStr.effet);
  const pRoll = {
    flavor:name === "" ? " - " : `${name}`,
    tooltip:await roll.getTooltip(),
    formula:[optDices.formula, ...partes].join(' + '),
    result:roll.total,
    isCritique:!noCrit && dadoNatural(roll) >= limiarDeCritico(dataCbt?.critique, optDices),
    effet:saves.map(save => save.dc).join(' / '),
    saves:saves,
    area:areaInfo(dataCbt, dataStr),
    text:dataCbt.text
  };

  const rollMsgData = {
    user: game.user.id,
    speaker: {
      actor: actor?.id || null,
      token: actor?.token?.id || null,
      alias: actor?.name || null,
    },
    style: CONST.CHAT_MESSAGE_STYLES.ROLL,
    rolls:[roll],
    content: await renderTemplate('systems/mutants-and-masterminds-3e/templates/roll/std.html', pRoll),
    sound: CONFIG.sounds.dice
  };

  await createMessage(rollMsgData);
}

/**
 * Rola um ataque do ator contra os alvos marcados, ou sem alvo. A ficha e a barra de macros passam por aqui,
 * para o nome, o bônus e as manobras serem sempre os mesmos. Com alvos, devolve o resultado por alvo.
 */
export async function rolarAtaque(actor, atk, {alt = false} = {}) {
  if(!actor || !atk?.settings) {
    ui.notifications.warn(game.i18n.localize('MM3.ROLL.SemAtaque'));
    return;
  }

  const name = atk.label ?? '';
  const total = Number(atk.attaque) || 0;
  const strategie = manobrasDoAtaque(actor, atk);
  const semTeste = Boolean(atk.settings.noatk);
  const tokens = canvas?.tokens?.placeables ?? [];
  const token = tokens.find(t => t.actor === actor) ?? tokens.find(t => t.actor && t.actor.id === actor.id);

  // Gancho para módulos (mm3e-better-attacks posiciona o molde da área antes de continuar).
  await Hooks.call('rollAttack', atk, token, strategie, alt);
  if((atk?.area?.has ?? false) && game.waitForTemplatePlacementLater) await game.waitForTemplatePlacementLater();

  const alvos = canvas?.scene ? [...game.user.targets.ids] : [];
  const data = {attaque:atk, strategie:strategie};

  if(alvos.length === 0) {
    if(semTeste) await rollWAtk(actor, name, data);
    else await rollAtk(actor, name, total, data, {alt:alt});

    await aoUsarAtaque(actor, atk);
    return;
  }

  if(semTeste) {
    for(const t of alvos) await rollTgt(actor, name, data, t);

    await aoUsarAtaque(actor, atk);
    return;
  }

  // Um ajuste só (Alt) vale para todos os alvos, e as rolagens saem em ordem.
  const mod = await modificadorDoAlt({alt:alt});
  if(mod === null) return;

  const result = {};
  for(const t of alvos) result[t] = await rollAtkTgt(actor, name, total, data, t, {mod:mod});

  return result;
}

/**
 * Depois de usar um ataque: o que ele cobra de quem ataca. Por ora, a condição que a falha Distração (ou outra
 * parecida) impõe ao atacante até o início do próximo turno dele (`atk.custo.status`).
 */
const usosRecentes = new Map();

async function aoUsarAtaque(actor, atk) {
  const status = atk?.custo?.status ?? [];
  if(!actor?.isOwner || status.length === 0) return;

  // Vários alvos no mesmo clique contam como um uso só.
  const chave = `${actor.uuid}:${atk._id ?? atk.label}`;
  const agora = Date.now();
  if(agora - (usosRecentes.get(chave) ?? 0) < 1500) return;
  usosRecentes.set(chave, agora);

  const novos = [];

  for(const s of status) {
    const dados = await setStatus(actor, s, false);
    if(!dados) continue;

    dados.flags = {[SYS]:{expira:{quando:'inicioDoTurno'}}};
    novos.push(dados);
  }

  if(novos.length > 0) await actor.createEmbeddedDocuments('ActiveEffect', novos);
}

//ROLL POUVOIR
export async function rollPwr(actor, id, dataKey={}) {
  const pwr = actor?.items?.get(id);

  if(!pwr) {
    ui.notifications.warn(game.i18n.localize('MM3.ROLL.SemPoder'));
    return;
  }

  const mod = await modificadorDoAlt(dataKey);
  if(mod === null) return;

  const optDices = getDices();
  const token = (canvas?.tokens?.placeables ?? []).find(t => t.actor?.id == actor.id);
  await Hooks.call('rollPower', pwr, token);

  const type = pwr.system.special;
  const rang = Number(type === 'dynamique' ? (actor.system.pwr?.[id]?.cout?.rang ?? 0) : pwr.system.cout.rang) || 0;
  const partes = [rang, ...(mod === 0 ? [] : [mod])];
  const roll = new Roll([optDices.dices, ...partes].join(' + '));
  await roll.evaluate();

  const pRoll = {
    flavor:`${pwr.name}`,
    tooltip:await roll.getTooltip(),
    formula:[optDices.formula, ...partes].join(' + '),
    result:roll.total,
    isCritique:dadoNatural(roll) >= Number(optDices.critique),
    action:pwr.system.action,
    portee:pwr.system.portee,
    duree:pwr.system.duree,
    descripteurs:Object.keys(pwr.system.descripteurs).length === 0 ? false : pwr.system.descripteurs,
    description:pwr.system.notes,
    effet:pwr.system.effets,
    // Cartão no estilo herói: tipo (cor), graduação e resumo do efeito.
    type:pwr.system.type,
    rank:rang,
    summary:pwr.system.effetsprincipaux,
  };

  const rollMsgData = {
    user: game.user.id,
    speaker: {
      actor: actor?.id || null,
      token: actor?.token?.id || null,
      alias: actor?.name || null,
    },
    style: CONST.CHAT_MESSAGE_STYLES.ROLL,
    rolls:[roll],
    content: await renderTemplate('systems/mutants-and-masterminds-3e/templates/roll/pwr.html', pRoll),
    sound: CONFIG.sounds.dice
  };

  await createMessage(rollMsgData);
}

export async function sendInChat(actor, itm) {
  let rank = 0;
  let labelrank = '';

  switch(itm.type) {
    case 'talent':
      labelrank = game.i18n.localize("MM3.Rang");
      rank = itm.system.rang;
      break;

    case 'equipement':
      labelrank = game.i18n.localize("MM3.Cout");
      rank = itm.system.cout;
      break;
  }

  const pData = {
    flavor:`${itm.name}`,
    labelrank:`${labelrank}`,
    rank:`${rank}`,
    description:`${itm.system.description}`,
    kind:itm.type,
  };

  const msgData = {
    user: game.user.id,
    speaker: {
      actor: actor?.id || null,
      token: actor?.token?.id || null,
      alias: actor?.name || null,
    },
    style: CONST.CHAT_MESSAGE_STYLES.ROLL,
    content: await renderTemplate('systems/mutants-and-masterminds-3e/templates/roll/msgdata.html', pData),
    sound: CONFIG.sounds.dice
  };

  await createMessage(msgData);
}

const metric = {
  "-5":"0.15",
  "-4":"0.50",
  "-3":"1",
  "-2":"2",
  "-1":"4",
  "0":"8",
  "1":"16",
  "2":"32",
  "3":"64",
  "4":"125",
  "5":"250",
  "6":"500",
  "7":"1000",
  "8":"2000",
  "9":"4000",
  "10":"8000",
  "11":"16000",
  "12":"32000",
  "13":"64000",
  "14":"125000",
  "15":"250000",
  "16":"500000",
  "17":"1000000",
  "18":"2000000",
  "19":"4000000",
  "20":"8000000",
  "21":"16000000",
  "22":"32000000",
  "23":"64000000",
  "24":"125000000",
  "25":"250000000",
  "26":"500000000",
  "27":"1000000000",
  "28":"2000000000",
  "29":"4000000000",
  "30":"8000000000",
};

const imperial = {
  "-5":"0.5",
  "-4":"1",
  "-3":"3",
  "-2":"6",
  "-1":"15",
  "0":"30",
  "1":"60",
  "2":"120",
  "3":"250",
  "4":"500",
  "5":"900",
  "6":"1800",
  "7":"2640",
  "8":"5280",
  "9":"10560",
  "10":"21120",
  "11":"42240",
  "12":"84480",
  "13":"158400",
  "14":"316800",
  "15":"633600",
  "16":"1320000",
  "17":"2640000",
  "18":"5280000",
  "19":"10560000",
  "20":"21120000",
  "21":"42240000",
  "22":"84480000",
  "23":"168960000",
  "24":"337920000",
  "25":"660000000",
  "26":"1320000000",
  "27":"2640000000",
  "28":"5280000000",
  "29":"10560000000",
  "30":"21120000000",
};

export function speedCalc(int) {
  const system = game.settings.get("mutants-and-masterminds-3e", "measuresystem");
  let used = system === 'metric' ? metric : imperial;
  let result;

  if(int <= 30) result = Number(used[int]);
  if(int > 30) {
    result = Number(used[30]);

    for(let i = 30;i < int;i++) {
      result = result*2;
    }
  }

  return result;
}

/** Manobras e a linha "Condições" de volta a zero (botão da ficha). */
export const MANOBRAS_ZERADAS = {
  attaqueoutrance:{attaque:0, defense:0},
  attaquedefensive:{attaque:0, defense:0},
  attaqueprecision:{attaque:0, effet:0},
  attaquepuissance:{attaque:0, effet:0},
  etats:{attaque:0, defense:0, effet:0},
};

export function commonHTML(html, origin, data={}) {
  const hasItm = data?.hasItem ?? false;
  const hasAtk = data?.hasAtk ?? false;
  const hasPwr = data?.hasPwr ?? false;
  const hasStr = data?.hasStr ?? false;
  const hasSpd = data?.hasSpd ?? false;
  const hasRoll = data?.hasRoll ?? false;
  const hasAdd = data?.hasAdd ?? false;

  // Id do item da linha clicada, lido do atributo: o .data() do jQuery converte ids que parecem números.
  const itemDaLinha = ev => origin.items.get($(ev.currentTarget).parents(".summary").attr("data-item-id"));

  if(hasItm) {
    html.find('.item-edit').click(ev => {
      itemDaLinha(ev)?.sheet.render(true);
    });

    html.find('.item-delete').click(async ev => {
      const item = itemDaLinha(ev);
      if(!item) return;

      const confirm = await deletePrompt(origin, item.name);
      if(!confirm) return;

      if(origin.system?.pwr?.[item.id] !== undefined) await origin.update(apagarCampo({}, `system.pwr.${item.id}`));

      await item.delete();
    });
  }

  if(hasAtk) {
    html.find('div.attaque i.editAtk').click(async ev => {
      const target = $(ev.currentTarget);
      const id = target.data('id');

      new editAtk(origin, id, [
        'typeAtk',
        'skill',
        'pwr',
        'area',
        'noatk',
        'nocrit',
        'baseDef',
        'save',
        'dmg',
        'affliction',
        'modAtk',
        'modEff',
        'defpassive',
        'ability',
      ]).handleDialog();
    });
  }

  if(hasPwr) {
    html.find('div.lPouvoirs select.link').change(async ev => {
      const target = $(ev.currentTarget);
      const item = itemDaLinha(ev);
      const val = target.val();
      const toLink = val === '' ? null : origin.items.get(val);

      if(!item) return;

      // Um efeito alternativo não pode custar mais do que o poder a que se liga.
      if(toLink) {
        const cout = Number(target.data('cout'))-1;
        const coutTotal = toLink.system.special === 'dynamique' ? toLink.system.cout.totalTheorique-1 : toLink.system.cout.total;

        if(coutTotal < cout) {
          target.val('');
          await item.update({'system.link':''});
          return;
        }
      }

      await item.update({'system.link':toLink ? val : ''});
    });

    html.find('a.rollPwr').click(async ev => {
      const target = $(ev.currentTarget);

      await rollPwr(origin, target.attr('data-id'), {shift:ev.shiftKey, alt:ev.altKey});
    });
  }

  if(hasStr) {
    html.find('a.resetStrategie').click(async ev => {
      await origin.update({'system.strategie':foundry.utils.deepClone(MANOBRAS_ZERADAS)});
    });

    html.find('div.range a.str').click(async ev => {
      const target = $(ev.currentTarget);
      const value = parseInt(target.data('value'));

      if(Number.isFinite(value)) await origin.update({[target.data('type')]:value});
    });
  }

  if(hasSpd) {
    html.find('a.selectspeed').click(async ev => {
      const target = $(ev.currentTarget);
      const id = target.data('id');

      setSpeed(origin, id);
    });
  }

  if(hasRoll) {
    html.find('a.roll').click(async ev => {
      if(ev.target.localName === "input") return;

      const target = $(ev.currentTarget);
      const type = target.data('type');
      const hasShift = ev.shiftKey;
      const hasAlt = ev.altKey;

      // Ataques seguem o mesmo caminho da barra de macros; o resto é um teste simples.
      if(type === 'attaque') await rolarAtaque(origin, getAtk(origin, target.attr('data-id'))?.data, {alt:hasAlt});
      else await rollStd(origin, target.data('name'), Number(target.data('total')), {shift:hasShift, alt:hasAlt});
    });
  }

  if(hasAdd) {
    html.find('a.add').click(async ev => {
      const target = $(ev.currentTarget);
      const type = target.data('type');
      const what = target.data('what');
      const update = {};

      switch(type) {
        case 'complications':
          update[`system.complications.${proximaChave(origin.system.complications)}`] = {label:"", description:""};
          break;

        case 'competence': {
          const comp = origin.system.competence[what];

          // Cópia do modelo: mesclar direto mudaria o modelo da ficha em memória.
          update[`system.competence.${what}.list.${proximaChave(comp.list)}`] = foundry.utils.mergeObject(
            foundry.utils.deepClone(comp.modele ?? {}), {_id:foundry.utils.randomID()}, {inplace:false});
          break;
        }

        case 'attaque':
          update[`system.attaque.${proximaChave(origin.system?.attaque)}`] = foundry.utils.mergeObject(foundry.utils.deepClone(CONFIG.MM3.StdAtk), {
            _id:foundry.utils.randomID(),
            label:game.i18n.localize('MM3.Adefinir'),
          });
          break;

        case 'vitesse':
          // A chave vem do maior número em uso: contar as entradas reaproveitava a chave de uma que já existia.
          update[`system.vitesse.list.${proximaChave(origin.system?.vitesse?.list, {prefixo:'v'})}`] = {
            'canDel':true,
            'label':"",
            'rang':0,
            'round':0,
            'kmh':0
          };
          break;
      }

      if(!foundry.utils.isEmpty(update)) await origin.update(update);
    });

    html.find('i.delete').click(async ev => {
      const target = $(ev.currentTarget);
      const type = target.data('type');
      const id = target.data('id');
      const what = target.data('what');
      const update = {};

      let label = '';

      switch(type) {
        case 'complications':
          label = origin.system.complications?.[id]?.label;
          apagarCampo(update, `system.complications.${id}`);
          break;

        case 'competence': {
          const entrada = origin.system.competence?.[what]?.list?.[id];

          label = entrada?.label;
          apagarCampo(update, `system.competence.${what}.list.${id}`);

          // Ataque que usava esta perícia de combate fica com o bônus que tinha, agora digitado nele.
          if(entrada?._id && (what === 'combatcontact' || what === 'combatdistance')) {
            for(const [chave, atk] of Object.entries(origin.system?.attaque ?? {})) {
              if(atk?.links?.skill !== entrada._id) continue;

              update[`system.attaque.${chave}.links.skill`] = '';
              update[`system.attaque.${chave}.type`] = 'other';
              update[`system.attaque.${chave}.attaque`] = Number(atk.attaque) || 0;
            }
          }
          break;
        }

        case 'attaque':
          label = origin.system.attaque?.[id]?.label;
          apagarCampo(update, `system.attaque.${id}`);
          break;

        case 'vitesse':
          label = origin.system.vitesse.list?.[id]?.label || game.i18n.localize('MM3.Vitesse');
          apagarCampo(update, `system.vitesse.list.${id}`);

          if(origin.system.vitesse.list?.[id]?.selected) update[`system.vitesse.list.base.selected`] = true;
          break;

        default:
          return;
      }

      const confirm = await deletePrompt(origin, label ?? '');
      if(!confirm) return;

      await origin.update(update);
    });
  }

  html.find('a.sendInfos').click(async ev => {
    const item = itemDaLinha(ev);

    if(item) await sendInChat(origin, item);
  });
}

export function getDataSubSkill(actor, skill, id) {
  const data = actor.system;
  let foundSkill = null;

  if(skill === 'other') return foundSkill;

  for (let key in data.competence[skill].list) {
      let obj = data.competence[skill].list[key];

      if (obj._id === id) {
        foundSkill = obj;
          break;
      }
  }

  return foundSkill;
}

export function getAtk(actor, id) {
  const data = actor.system;
  let foundAtk = null;

  for (let key in data.attaque) {
      let obj = data.attaque[key];

      if (obj._id === id) {
        foundAtk = {
          key:key,
          data:obj
        };
          break;
      }
  }

  return foundAtk;
}

/** Dados de um efeito ativo para uma condição do sistema, ou undefined se o id não está em CONFIG.statusEffects. */
export function getStatusData(statusId) {
  const status = CONFIG.statusEffects.find((se) => se.id === statusId);
  if(!status) return undefined;

  const update = {
    name: game.i18n.localize(status.name ?? status.label),
    img: status.img,
    // O campo só existe do Foundry 14 em diante.
    showIcon: CONST.ACTIVE_EFFECT_SHOW_ICON?.ALWAYS,
    statuses:[status.id]
  };

  if(status.changes) update.changes = status.changes;

  return update;
}

/**
 * Dá uma condição ao ator. Devolve os dados do efeito, ou undefined se o ator já tem a condição (ou se ela não
 * existe). Com `autoAdd` falso só monta os dados: quem chama cria o efeito.
 */
export async function setStatus(actor, statusId, autoAdd=true) {
  if(!actor || hasStatus(actor, statusId)) return undefined;

  const update = getStatusData(statusId);
  if(!update) {
    console.warn(`MM3 | condição desconhecida: "${statusId}"`);
    return undefined;
  }

  if(autoAdd) await actor.createEmbeddedDocuments("ActiveEffect", [update]);

  return update;
}

/** Tira uma condição do ator (todos os efeitos que a dão). */
export async function deleteStatus(actor, statusId) {
  const ids = (actor?.effects ?? []).filter((effect) => effect.statuses.has(statusId)).map(effect => effect.id);

  if(ids.length > 0) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
}

/** O efeito do ator que dá essa condição, se houver. */
export function hasStatus(actor, statusId) {
  return (actor?.effects ?? []).find((effect) => effect.statuses.has(statusId));
}

export function setSpeed(actor, speedId) {
  const data = actor.system.vitesse.list;

  let update = {};

  for(let v in data) {
    update[`system.vitesse.list.${v}.selected`] = false;
  }

  update[`system.vitesse.list.${speedId}.selected`] = true;

  actor.update(update);
}

/* -------------------------------------------- */
/*  Modificadores de poderes e vantagens        */
/* -------------------------------------------- */

export function prepareEffects(item, context) {
  const system = context.data.system;

  system.effects = item.effects;
}

/** Variante (grupo de modificadores) a que um efeito pertence. */
function varianteDoEfeito(effect) {
  return effect?.getFlag?.('mutants-and-masterminds-3e', 'variante') ?? effect?.flags?.['mutants-and-masterminds-3e']?.variante;
}

/** Cópia editável das mudanças de um efeito: o documento nunca é alterado no lugar. */
function copiarMudancas(effect) {
  return foundry.utils.deepClone(effect?._source?.system?.changes ?? []);
}

/** Um modificador em branco (soma). */
function mudancaNova() {
  return {key:"", type:"add", value:"0", priority:null};
}

/** Grava as mudanças de um efeito do item. */
export async function updateEffects(item, id, changes) {
  if(!item.effects.has(id)) return;

  await item.updateEmbeddedDocuments('ActiveEffect', [{"_id":id, "system.changes":changes}]);
}

/** Renomeia a variante (o efeito e a entrada da lista do item). Nome em branco não é gravado. */
export async function updateVarianteName(item, id, name) {
  const effect = item.effects.get(id);
  const novo = String(name ?? '').trim();

  if(!effect || novo === '' || novo === effect.name) return;

  await item.updateEmbeddedDocuments('ActiveEffect', [{"_id":id, name:novo}]);
}

/** Cria um efeito (variante) no item. */
export async function createEffects(item, name, variante, {changes = [], disabled = true} = {}) {
  return item.createEmbeddedDocuments('ActiveEffect', [{
    name: name || item.name,
    flags:{
      'mutants-and-masterminds-3e':{
        variante:variante
      }
    },
    system:{changes:changes},
    disabled:disabled
  }]);
}

export function loadEffectsContext(context) {
  const mods = CONFIG.MM3.listmods;
  let effects = {};

  for(let m in mods) {
    let label = ``;

    if(m.includes('caracteristique')) {
      label = `${game.i18n.localize('MM3.Caracteristique')} : `;
    } else if(m.includes('defense')) {
      label = `${game.i18n.localize('MM3.DEFENSE.Label')} : `;
    } else if(m.includes('competence')) {
      label = `${game.i18n.localize('MM3.Competence')} : `;
    } else if(m.includes('strategie')) {
      label = `${game.i18n.localize('MM3.STRATEGIE.Limite')} : `;
    } else {
      label = `${game.i18n.localize('MM3.Autre')} : `;
    }

    effects[m] = `${label}${game.i18n.localize(mods[m])}`;
  }

  context.item.listMods = effects;
  context.item.listSurcharge = {
    'surcharge':'MM3.EFFECTS.Surcharge',
    'surchargeranks':'MM3.EFFECTS.SurchargeRanks',
    'ranks':'MM3.EFFECTS.Ranks'
  };
}

/**
 * Liga o editor de modificadores da ficha do item. `single`: o item tem um grupo só (vantagens);
 * senão, tem variantes (poderes). `permanent`: os modificadores nascem ligados.
 */
export function loadEffectsHTML(html, item, permanent=false, single=false) {
  const disabled = permanent ? false : true;
  // No modo de um grupo só, vale o efeito marcado "e0" ou, em itens antigos, o primeiro.
  const unico = () => item.effects.find(itm => varianteDoEfeito(itm) === 'e0') ?? item.effects.contents[0];
  // Altera uma das mudanças de um efeito e grava.
  const editar = async (id, key, alterar) => {
    const effect = item.effects.get(id);
    const changes = copiarMudancas(effect);

    if(!effect || !changes[key]) return;

    alterar(changes[key], changes);
    await updateEffects(item, id, changes);
  };

  if(single) {
    html.find(`i.addMod`).click(async ev => {
      ev.preventDefault();
      const effect = unico();

      if(!effect) await createEffects(item, item.name, 'e0', {changes:[mudancaNova()], disabled:disabled});
      else await updateEffects(item, effect.id, [...copiarMudancas(effect), mudancaNova()]);
    });

    html.find(`input.varianteName`).blur(async ev => {
      const effect = unico();

      if(effect) await updateVarianteName(item, effect.id, $(ev.currentTarget).val());
    });
  } else {
    html.find(`input.varianteName`).blur(async ev => {
      const target = $(ev.currentTarget);

      await updateVarianteName(item, target.attr('data-id'), target.val());
    });

    html.find(`i.addVMod`).click(async ev => {
      ev.preventDefault();
      const usadas = [
        ...Object.keys(item.system?.listEffectsVariantes ?? {}),
        ...item.effects.map(e => varianteDoEfeito(e) ?? ''),
      ].map(v => parseInt(String(v).replace('e', ''))).filter(Number.isFinite);
      const n = Math.max(0, ...usadas)+1;
      const variante = `e${n}`;
      const name = `${game.i18n.localize('MM3.EFFECTS.Variante')} ${n}`;
      const update = {[`system.listEffectsVariantes.${variante}`]:name};

      if(item.effects.size === 0) update[`system.effectsVarianteSelected`] = variante;

      await createEffects(item, name, variante);
      await item.update(update);
    });

    html.find(`i.deleteVMod`).click(async ev => {
      ev.preventDefault();
      const effect = item.effects.get($(ev.currentTarget).attr('data-id'));
      if(!effect) return;

      const variante = varianteDoEfeito(effect);
      const update = {};

      // A variante apagada sai da lista; se era a escolhida, o poder volta a usar a primeira que sobrar.
      if(variante) apagarCampo(update, `system.listEffectsVariantes.${variante}`);
      if(variante === item.system.effectsVarianteSelected) update['system.effectsVarianteSelected'] = '';

      await effect.delete();
      if(!foundry.utils.isEmpty(update)) await item.update(update);
    });

    html.find(`i.addMod`).click(async ev => {
      ev.preventDefault();
      const effect = item.effects.get($(ev.currentTarget).attr('data-id'));

      if(effect) await updateEffects(item, effect.id, [...copiarMudancas(effect), mudancaNova()]);
    });
  }

  html.find(`div.effectsBlock select.effect`).change(async ev => {
    ev.preventDefault();
    const target = $(ev.currentTarget);
    const value = target.val();

    await editar(target.attr('data-id'), Number(target.attr('data-key')), change => {
      const split = String(change.key ?? '').split('.');
      let k = `${value}.bonuses`;

      if(split[split.length-2] === 'ranks') k = `${value}.ranks.${item._id}`;
      else if(split[split.length-2] === 'surchargeranks') k = `${value}.surchargeranks.${item._id}`;
      else if(split[split.length-1] === 'surcharge') k = `${value}.surcharge`;

      change.key = k;
    });
  });

  html.find(`div.effectsBlock select.surcharge`).change(async ev => {
    ev.preventDefault();
    const target = $(ev.currentTarget);
    const value = target.val();

    await editar(target.attr('data-id'), Number(target.attr('data-key')), change => {
      const split = String(change.key ?? '').split('.');

      if(split.includes('ranks') || split.includes('surchargeranks')) {
        split.pop();
        split.pop();
      } else if(split.includes('surcharge') || split.includes('bonuses')) split.pop();

      // Substituir (o valor vira o total) ou somar; "por graduação" multiplica pela graduação do item.
      if(value === 'surcharge') {
        split.push('surcharge');
        change.type = 'override';
      }
      else if(value === 'surchargeranks') {
        split.push('surchargeranks');
        split.push(item._id);
        change.type = 'override';
      }
      else if(value === 'ranks') {
        split.push('ranks');
        split.push(item._id);
        change.type = 'add';
      }
      else {
        split.push('bonuses');
        change.type = 'add';
      }

      change.key = split.join('.');
    });
  });

  html.find(`div.effectsBlock input`).blur(async ev => {
    ev.preventDefault();
    const target = $(ev.currentTarget);
    const value = target.val();

    await editar(target.attr('data-id'), Number(target.attr('data-key')), change => { change.value = value; });
  });

  html.find(`i.deleteMod`).click(async ev => {
    ev.preventDefault();
    const header = $(ev.currentTarget).parents(".effectsChanges");

    await editar(header.attr("data-id"), Number(header.attr("data-key")), (change, changes) => { changes.splice(changes.indexOf(change), 1); });
  });

  html.find(`a.btnEdit`).click(async ev => {
    ev.preventDefault();

    await item.update({[`system.edit`]:!(item.system?.edit ?? false)});
  });
}

/** Ao fechar a ficha do item: grava o que ficou digitado nos modificadores e nos nomes das variantes. */
export async function loadEffectsClose(item) {
  const form = $(item.sheet.form);
  const porEfeito = new Map();

  for(const i of form.find('input.effect')) {
    const id = $(i).attr('data-id');
    const key = Number($(i).attr('data-key'));
    const effect = item.effects.get(id);
    if(!effect) continue;

    const changes = porEfeito.get(id) ?? copiarMudancas(effect);

    if(changes[key] && String(changes[key].value) !== String($(i).val())) {
      changes[key].value = $(i).val();
      porEfeito.set(id, changes);
    }
  }

  for(const [id, changes] of porEfeito) await updateEffects(item, id, changes);

  for(const i of form.find('input.varianteName')) {
    const id = $(i).data('single')
      ? (item.effects.find(itm => varianteDoEfeito(itm) === 'e0') ?? item.effects.contents[0])?.id
      : $(i).attr('data-id');

    if(id) await updateVarianteName(item, id, $(i).val());
  }
}


/* -------------------------------------------- */
/*  Aflição cumulativa                          */
/* -------------------------------------------- */

/** O ataque é de uma aflição com o extra Cumulativa (no poder ligado ou no texto do ataque)? */
export function ehCumulativa(actor, atk) {
  if(!atk?.isAffliction) return false;
  const pwr = actor?.items?.get(atk?.links?.pwr ?? '');
  const extras = Object.values(pwr?.system?.extras ?? {}).map(e => e?.name ?? '');
  return extras.some(n => /cumulativ/i.test(n)) || /cumulativ/i.test(atk?.text ?? '');
}

/** O ataque tem o extra Multiataque (no poder ligado ou no texto)? */
export function ehMultiataque(actor, atk) {
  const pwr = actor?.items?.get(atk?.links?.pwr ?? '');
  const extras = Object.values(pwr?.system?.extras ?? {}).map(e => e?.name ?? '');
  return extras.some(n => /multiataque|multiattack/i.test(n)) || /multiataque|multiattack/i.test(atk?.text ?? '');
}

/** Bônus na CD do salvamento por acerto crítico (+5) e por Multiataque (+2 com 2 graus, +5 com 3 ou mais). */
function bonusDeAcerto(actor, atk, {crit = false, graus = 1, area = false} = {}) {
  if(area) return {bonus:0, nota:''};
  const partes = [];
  let bonus = 0;
  if(crit) { bonus += 5; partes.push(game.i18n.localize('MM3.ACERTO.Critico')); }
  if(ehMultiataque(actor, atk) && graus >= 2) {
    const b = graus >= 3 ? 5 : 2;
    bonus += b;
    partes.push(game.i18n.format('MM3.ACERTO.Multiataque', {n:b}));
  }
  return {bonus, nota:partes.join(' · ')};
}
