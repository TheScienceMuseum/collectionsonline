const getNestedProperty = require('../nested-property');
const getValues = require('./get-values');
const getJSONLD = require('./json-ld');
const typeMapping = require('../type-mapping');
const licenses = require('../../fixtures/licenses');
const usersList = require('../../fixtures/users');
const associationList = require('../../fixtures/associations');
const prettyStatus = require('../helpers/json-to-html-data/pretty-status');
const dataLayer = require('./data-layer');
const getDescription = require('../helpers/json-to-html-data/get-description');
const getMuseumAccess = require('../helpers/json-to-html-data/get-museum-access');
const uppercaseFirstChar = require('../helpers/utils').uppercaseFirstChar;
const normaliseWikidata = require('../helpers/normalise-wikidata');
const encodeFilterValue = require('../helpers/encode-filter-value');
const DAILY_HERALD_ID = 'co205344';

module.exports = (resource) => {
  const masthead = getMasthead(resource.data);
  const title = getValues.getTitle(resource.data);
  // Maker filters match the indexed name (summary.title, e.g. "Babbage, Charles"
  // for AdLib people), not the display-order title.
  const makerFilterValue = encodeFilterValue(resource.data.attributes?.summary?.title || title);
  const type = getType(resource.data);
  const links = getLinks(resource.data);
  const related = getRelated(resource, type);
  const aiRelated = getAIRelated(resource, type);
  const museumAccess = getMuseumAccess(resource.data);
  const system = getValues.getSystem(resource.data);
  const description = getDescription(resource.data);
  const displayLocation = getValues.getDisplayLocations(resource.data);
  const level = getValues.getDocumentLevel(resource.data);
  const date = getValues.getDate(resource.data);
  const parent = getParent(resource);
  const fonds = getFonds(resource);
  const images = getImages(resource.data, description);
  let identifier = getIdentifier(resource.data);
  identifier = identifier ? identifier.value : null;
  const uid = getUID(resource.data);
  const museums = require('../../fixtures/museums');
  const navigation = require('../../fixtures/navigation');
  const jsonLD = getJSONLD[typeMapping.toInternal(type)](resource);
  const breadcrumbLD = getJSONLD.breadcrumb(resource);
  const tree = sortTree(resource.tree);
  const current = getNestedProperty(resource, 'data.attributes.@admin.uid');
  const grouping = getResourceGroupingType(resource);
  const displayBox = getGroupDisplayData(resource);
  const childRecords = getChildRecords(resource.data, links);
  const counts = getCounts(resource.data);
  const childRecordsHaveImages = doChildRecordsHaveImages(childRecords);
  const titlePage =
    getValues.getTitle(resource.data) + ' | Science Museum Group Collection';
  const metaDescription = buildRecordMetaDescription(resource.data, title, type, date, description);
  const ogType = type === 'people' ? 'profile' : 'article';
  const robotsMeta = 'index, follow';
  const fact = getFacts(resource, links);
  const details = getDetails(resource, links);
  const layerData = fact.concat(details);
  if (displayLocation) {
    layerData.push(formatDisplayLocation(displayLocation));
  }
  const layer = dataLayer(type, layerData);
  const wikidata = getWikiLink(resource.data);
  const sketchfab = getSketchFab(resource.data);
  const youtube = getYouTube(resource.data);
  const audioplayer = getAudio(resource.data);
  const rotational = getRotational(resource.data);
  const inProduction = Boolean(resource.inProduction);

  const dublinCore = buildDublinCore(resource, type, title, date, description);

  return {
    title,
    makerFilterValue,
    titlePage,
    metaDescription,
    ogType,
    robotsMeta,
    type,
    fact,
    related,
    aiRelated,
    museumAccess,
    description,
    details,
    displayLocation,
    system,
    level,
    date,
    links,
    identifier,
    uid,
    parent,
    fonds,
    images,
    museums,
    navigation,
    jsonLD,
    breadcrumbLD,
    dublinCore,
    tree,
    current,
    layer,
    wikidata,
    sketchfab,
    audioplayer,
    youtube,
    rotational,
    masthead,
    inProduction,
    childRecords,
    childRecordsHaveImages,
    grouping,
    displayBox,
    counts
  };
};

function buildRecordMetaDescription (data, title, type, date, description) {
  const MAX_LENGTH = 500;

  // Prefer the full first paragraph of description text
  const descText = extractDescriptionText(description);
  if (descText) {
    return descText.length > MAX_LENGTH ? descText.substring(0, MAX_LENGTH - 3) + '...' : descText;
  }

  // Fall back to a generated sentence when no description text exists
  switch (type) {
    case 'people': {
      const occupation = getNestedProperty(data, 'attributes.occupation');
      const occText = occupation && occupation[0] ? occupation[0].value : null;
      return occText
        ? `Discover ${title}, ${occText}, in the Science Museum Group Collection.`
        : `Discover ${title} in the Science Museum Group Collection.`;
    }
    case 'objects': {
      const dateStr = date ? ` (${date})` : '';
      return `Explore ${title}${dateStr} in the Science Museum Group Collection.`;
    }
    case 'documents':
      return `Explore ${title} in the Science Museum Group Collection archives.`;
    case 'group':
      return `Explore ${title} in the Science Museum Group Collection.`;
    default:
      return `Explore ${title} in the Science Museum Group Collection.`;
  }
}

function extractDescriptionText (description) {
  if (!description) return null;
  const source = description.primary || description.web || description.briefbiog;
  if (!source || !source.initialDescription) return null;
  // initialDescription is an array of strings (paragraph lines)
  const text = Array.isArray(source.initialDescription)
    ? source.initialDescription.join(' ')
    : source.initialDescription;
  // Strip HTML tags
  return text.replace(/<[^>]+>/g, '').trim();
}

function getMasthead (data) {
  const masthead = [];
  // add hardcoded entry for Building One
  // should come from the index or a fixture longer term
  if (data.attributes['@admin']?.uid === 'c83918') {
    masthead.image = 'https://collection.sciencemuseumgroup.org.uk/assets/img/explore/banner/1600/hawkins-building-wide.jpg';
    masthead.title = 'Hawking Building Freestanding Grid';
    masthead.shade = 'dark';
  }
  return masthead.image ? masthead : null;
}

function getSketchFab (data) {
  const values = [];
  if (data.attributes.enhancement && data.attributes.enhancement.web) {
    if (!Array.isArray(data.attributes.enhancement.web)) return;
    data.attributes.enhancement.web.forEach((el) => {
      if (el && el.platform && el.platform === 'sketchfab') {
        values.push(el);
      }
    });
    return values.length ? values : null;
  }
  return null;
}

function getYouTube (data) {
  const values = [];
  if (data.attributes?.enhancement?.web && Array.isArray(data.attributes.enhancement.web)) {
    data.attributes.enhancement.web.forEach((el) => {
      if (el?.platform && el.platform === 'youtube') {
        values.push(el);
      }
    });
    return values.length ? values : null;
  }
  return null;
}

function getRotational (data) {
  const values = [];
  if (data.attributes?.enhancement?.web && Array.isArray(data.attributes.enhancement.web)) {
    data.attributes.enhancement.web.forEach((el) => {
      if (el?.platform && el.platform === '3D') {
        const modifiedEl = { ...el, platform: 'rotational' };
        values.push(modifiedEl);
      }
    });
    return values.length ? values : null;
  }
  return null;
}

function getAudio (data) {
  const values = [];
  if (data.attributes?.enhancement?.web && Array.isArray(data.attributes.enhancement.web)) {
    data.attributes.enhancement.web.forEach((el) => {
      if (!el?.platform) return;

      const urlRegex = /^https/;
      const processedEl = { ...el };

      if (el.platform === 'oralhistory') {
        processedEl.prefix = 'https://smgco-oralhistories.s3-eu-west-1.amazonaws.com';
        values.push(processedEl);
      } else if (el.platform === 'audio') {
        processedEl.prefix = 'https://smgco-audio.s3-eu-west-1.amazonaws.com';
        processedEl.audiofile = el.audiofile || `${processedEl.prefix}/${el.id}`;
        values.push(processedEl);
      }

      if (el.thumbnail && !urlRegex.test(el.thumbnail)) {
        processedEl.thumbnail = `${processedEl.prefix}/${el.thumbnail}`;
      }
    });
    return values.length ? values : null;
  }
  return null;
}

function formatDisplayLocation (location) {
  if (!location) return null;
  // location is now an array; use first entry for the data layer
  const first = Array.isArray(location) ? location[0] : location;
  if (!first) return null;
  const value = first.museum + (first.gallery ? ' : ' + first.gallery : '');
  return { key: 'Display Location', value, link: first.link };
}

// use formatDisplayLocation instead
// function getDisplayLocation (data) {
//   let value = getNestedProperty(data, 'attributes.locations.0.value');
//   // check if new hierarchy facility avaliable
//   // and if so use instead of location
//   if (
//     data.attributes.facility &&
//     data.attributes.facility[0] &&
//     data.attributes.facility[0]['@hierarchy']
//   ) {
//     let site = '';
//     let gallery = '';
//     data.attributes.facility[0]['@hierarchy'].forEach((f) => {
//       if (f['@datatype'] === 'site') {
//         site = f.name[0].value;
//       }
//       if (f['@datatype'] === 'permanent gallery') {
//         gallery = f.name[0].value;
//       }
//     });
//     value = site + ' : ' + gallery;
//   }
//   return value ? { key: 'Display Location', value, link: value } : null;
// }

function getWikiLink (data) {
  return normaliseWikidata.getQCode(data.wikidata);
}

function getType (data) {
  return data.type;
}

function getLinks (data) {
  return data.links;
}

function getFacts (resource, links) {
  // Need confirmation of what attributes to use as facts
  // TODO: only get attributes relevant to specific resource type
  const occupation = getValues.getOccupation(resource.data, links);
  const nationality = getValues.getNationality(resource.data);
  const born = getValues.getBorn(resource.data, links);
  const makers = getValues.getMakers(resource);
  const made = resource.data.type !== 'people' ? getMade(resource, links) : null;
  const fonds = getFondsFact(resource);

  return [occupation, nationality, born, made, fonds]
    .concat(makers)
    .filter((el) => el);
}

function getAIRelated (resource, type) {
  return resource.data.relatedAIItems;
}

function getRelated (resource, type) {
  if (resource.data.relationships) {
    const related = {};
    Object.keys(resource.data.relationships).forEach((group) => {
      related[group] = resource.data.relationships[group].data.map((item) => {
        return resource.included.find((inc) => inc.id === item.id);
      });
    });

    if (related.people) {
      // Pre-build a lowercase set of all allowed role values for fast lookup.
      const allowedRoles = new Set(
        [...usersList, ...associationList].map((r) => r.toLowerCase())
      );

      // Normalise each entry: lowercase the role if allowed, null it otherwise.
      // Spread into new objects to avoid mutating shared included references.
      // Deduplication is guaranteed upstream (getRelationships) so no seen-map needed here.
      related.people = related.people
        .filter(Boolean)
        .map((e) => {
          const roleValue = getNestedProperty(e, 'attributes.role.value');
          const roleLower = roleValue ? String(roleValue).toLowerCase() : null;
          const role = (roleLower && allowedRoles.has(roleLower))
            ? { ...e.attributes.role, value: roleLower }
            : null;
          const displayTitle = getValues.getTitle(e) ||
            getNestedProperty(e, 'attributes.summary.title');
          return { ...e, attributes: { ...e.attributes, role }, displayTitle };
        })
        .sort((a, b) => {
          const nameA = (getNestedProperty(a, 'attributes.summary.title') || '').toLowerCase();
          const nameB = (getNestedProperty(b, 'attributes.summary.title') || '').toLowerCase();
          return nameA < nameB ? -1 : nameA > nameB ? 1 : 0;
        });
    }
    if (related.organisations) {
      related.organisations = related.organisations
        .filter(Boolean)
        .map((e) => {
          const displayTitle = getValues.getTitle(e) ||
            getNestedProperty(e, 'attributes.summary.title');
          return { ...e, displayTitle };
        });
    }
    return related;
  }
}

function getDetails (resource, links) {
  // Need confirmation of what attributes to use as details
  // TODO: only get attributes relevant to specific resource type
  const website = getWebsite(resource.data);
  const category = getCategory(resource.data, links);
  const collection = getCollection(resource.data, links);
  const accession = getAccession(resource.data);
  const materials = getMaterials(resource.data);
  const measurements = getMeasurements(resource.data);
  const extent = getExtent(resource.data);
  const identifier = getIdentifier(resource.data);
  const access = getAccess(resource.data);
  const legal = getLegal(resource.data);
  const arrangement = getArrangement(resource.data);
  const transcriptions = getTranscriptions(resource.data);
  const objectType = getObjectType(resource.data, links);
  const taxonomy = getTaxonomy(resource, links);
  const subject = getSubject(resource.data, links);
  return [
    website,
    category,
    collection,
    accession,
    materials,
    measurements,
    extent,
    identifier,
    subject,
    access,
    arrangement,
    transcriptions,
    objectType,
    taxonomy
  ]
    .concat(legal)
    .filter((el) => el);
}

function getSubject (data) {
  const subjects = getNestedProperty(data, 'attributes.content.subjects');
  if (subjects) {
    const values = subjects.map((subject) => {
      return {
        value: uppercaseFirstChar(subject.summary_title)
      };
    });
    return { key: 'Subject', value: values };
  } else {
    return null;
  }
}

function getWebsite (data) {
  const value = getNestedProperty(data, 'attributes.website');
  return value ? { key: 'Website', value, link: value } : null;
}

function getMade (resource, links) {
  const date = getValues.getDisplayMadeDate(resource.data);
  const places = getMadePlace(resource);
  const placeLinks =
    places &&
    places.map(function (p) {
      const unknown = p.match(/unknown|unidentified|unattributed/i);
      return {
        value: unknown ? unknown[0] : p,
        link: unknown ? null : links.root + '/search/places/' + encodeFilterValue(p)
      };
    });
  // Built from the raw value — createDateLink expects the numeric form.
  const dateLink = createDateLink(getValues.getMadeDate(resource.data), links);

  if (date || places) {
    return {
      key: 'Made',
      place: placeLinks,
      date: { value: date, link: dateLink }
    };
  } else {
    return null;
  }
}

function createDateLink (date, links) {
  if (!date || !links) {
    return null;
  }
  let dateFrom = date;
  let dateTo = date;
  if (/[^\d]/.test(date)) {
    const splitDate = date.split('-');
    if (splitDate.length === 2 && splitDate[0].length === 4) {
      dateFrom = splitDate[0];
      if (splitDate[1].length === 4) {
        dateTo = splitDate[1];
      } else {
        dateTo = splitDate[0];
      }
    } else {
      return null;
    }
  }
  return (
    links.root +
    '/search/date[from]/' +
    encodeURIComponent(dateFrom) +
    '/date[to]/' +
    encodeURIComponent(dateTo)
  );
}

function getMadePlace (resource) {
  const places = [];
  if (resource.included) {
    resource.included.forEach((el) => {
      // if (el.type === 'place' && getNestedProperty(el, 'attributes.role.value') === 'made') {
      // 25-11-2022 : Assume default place 'role' is made
      if (el.type === 'place') {
        places.push(getNestedProperty(el, 'attributes.summary.title'));
      }
    });
    return places.length ? places : null;
  }
}

function getCategory (data, links) {
  const values = [];
  if (data.attributes.category) {
    data.attributes.category.forEach((category) => {
      values.push(category.name);
    });
    return {
      key: 'Category',
      value: values.toString(),
      link: links.root + '/search/categories/' + encodeFilterValue(values.toString())
    };
  } else {
    return null;
  }
}

// lifecycle.collection.collector.summary.title
function getCollection (data, links) {
  const values = [];
  if (data.attributes.cumulation?.collector) {
    data.attributes.cumulation.collector.forEach((collection) => {
      values.push(collection.summary?.title);
    });
  }
  if (values.length) {
    return {
      key: 'Collection',
      value: values.toString(),
      link: links.root + '/search/collection/' + encodeFilterValue(values.toString())
    };
  } else {
    return null;
  }
}

function getUID (data) {
  const adminData = data.attributes
    ? data.attributes['@admin']
    : data['@admin'];
  const uid = adminData && adminData.uid ? adminData.uid : null;
  return uid;
}

function getAccession (data) {
  let value;
  if (data.attributes.identifier) {
    data.attributes.identifier.forEach((el) => {
      if (el.type === 'accession number') {
        value = el.value;
      }
    });
    return value ? { key: 'Object Number', value } : null;
  } else {
    return null;
  }
}

function getMaterials (data) {
  let values;
  const materialData = data.attributes && data.attributes.material;
  if (materialData) {
    values = materialData.map((material) => {
      const value = material.value.split(';').map((v) => v.trim());
      const links = Array.isArray(value)
        ? value.map((v) => `/search/objects/material/${encodeFilterValue(v)}`)
        : [`/search/objects/material/${encodeFilterValue(value)}`];
      return {
        value,
        link: links
      };
    });
    return { key: 'Materials', value: values };
  } else {
    return null;
  }
}

function getExtent (data) {
  if (data.type !== 'documents' || !data.attributes.measurements || !data.attributes.measurements.extent) {
    return null;
  }
  return { key: 'Extent', value: data.attributes.measurements.extent };
}

function getMeasurements (data) {
  const values = [];

  // archive documents — format dimensions grouped by part
  if (data.attributes.measurements && data.type === 'documents') {
    if (data.attributes.measurements.dimensions) {
      const partGroups = {};
      data.attributes.measurements.dimensions.forEach(function (el) {
        const part = el.part || 'Whole';
        if (!partGroups[part]) {
          partGroups[part] = [];
        }
        partGroups[part].push(el);
      });

      const parts = Object.keys(partGroups);
      const singleWhole = parts.length === 1 && parts[0] === 'Whole';

      parts.forEach(function (part) {
        if (!singleWhole) {
          values.push('<div>' + part + '</div>');
        }
        partGroups[part].forEach(function (dim) {
          const indent = singleWhole ? '' : ' style="margin-left:1em"';
          if (dim.value && dim.units && dim.dimension) {
            values.push('<div' + indent + '>' + dim.value + dim.units + ' (' + dim.dimension + ')</div>');
          } else if (dim.value) {
            values.push('<div' + indent + '>' + dim.value + '</div>');
          }
        });
      });
    }
    return values.length ? { key: 'Measurements', value: values.join('') } : null;
  }

  // object measurements
  if (data.attributes.measurements && data.type === 'objects') {
    if (data.attributes.measurements.display) {
      values.push(data.attributes.measurements.display + '<br>');
    } else if (data.attributes.measurements.dimensions) {
      data.attributes.measurements.dimensions.forEach((el) => {
        if (el.dimension && el.units !== 'in') {
          values.push(el.dimension + ': ' + el.value + el.units + '<br>');
        }
      });
    }
  }

  // component measurements
  if (data.attributes.component && data.type === 'objects') {
    data.attributes.component.forEach((el) => {
      if (el.measurements) {
        if (el.measurements.display) {
          values.push(el.measurements.display + '<br>');
        } else if (el.measurements.dimensions) {
          el.measurements.dimensions.forEach((dim) => {
            if (el.name === 'object weight' && dim.units !== 'lbs') {
              values.push(el.name + ': ' + dim.value + dim.units + '<br>');
            } else if (dim.dimension && dim.units !== 'in') {
              values.push(
                dim.dimension + ': ' + dim.value + dim.units + '<br>'
              );
            }
          });
        }
      }
    });
  }

  // fallback: use catalogue dimensions summary when no other measurements rendered
  if (values.length === 0 && data.attributes.measurements && data.type === 'objects') {
    if (data.attributes.measurements.dimensions) {
      data.attributes.measurements.dimensions.forEach((el) => {
        if (el.type === 'catalogue dimensions' && el.value) {
          el.value.split('; ').forEach((part) => {
            values.push(part + '<br>');
          });
        }
      });
    }
  }

  return values.length ? { key: 'Measurements', value: values.join('') } : null;
}

function getIdentifier (data) {
  let value;
  const identifierData = data.attributes?.identifier;
  if (identifierData) {
    identifierData.forEach((el) => {
      if (el.type !== 'accession number' && el.primary) {
        value = el.value;
      }
    });
    return value ? { key: 'Identifier', value } : null;
  } else {
    return null;
  }
}

function getAccess (data) {
  const value = getNestedProperty(data, 'attributes.access.note.0.value');
  return value ? { key: 'Access', value } : null;
}

function getLegal (data) {
  let legals = [];
  let value;
  let key;
  if (getNestedProperty(data, 'attributes.legal')) {
    Object.keys(data.attributes.legal).forEach((el) => {
      key = el;
      if (
        typeof data.attributes.legal[el] === 'object' &&
        data.attributes.legal[el].length &&
        el === 'rights'
      ) {
        data.attributes.legal[el].forEach(function (r) {
          if (r.type && r.type.toLowerCase() === 'copyright') {
            value = r.holder;
          } else if (r.holder) {
            value = r.holder;
          } else if (r.details) {
            value = r.details;
          }
        });
      } else {
        value = data.attributes.legal[el];
      }
      legals.push(value ? { key, value } : null);
    });
  }
  legals = legals.filter(Boolean);

  return legals.map(function (l) {
    return {
      key: l.key,
      value: prettyStatus(l.value) || l.value
    };
  });
}

function getArrangement (data) {
  const value = getNestedProperty(data, 'attributes.arrangement.system.0');
  return value ? { key: 'System of Arrangement', value } : null;
}

function getTranscriptions (data) {
  const transcriptions = [];
  if (data.attributes.transcriptions) {
    data.attributes.transcriptions.forEach((el) => {
      transcriptions.push(el.value.replace(/\r\n|\n|\r/gm, '<br />'));
    });
    return { key: 'Transcription', value: transcriptions.join('<hr />') };
  } else {
    return null;
  }
}

function getObjectType (data, links) {
  let value;
  const objectTypeData = data.attributes?.name;
  if (data.type !== 'people' && objectTypeData) {
    value = objectTypeData
      .filter((el) => {
        // skips "catalogue name"
        return el.type === 'object name';
      })
      .filter((el) => {
        return (
          el.value.toLowerCase() !== 'torture' ||
          el.value.toLowerCase() !== 'religion (primitive)'
        );
      })
      .filter((a, b, c) => {
        return c.indexOf(a) === b; // remove duplicates
      })
      .map((el) => {
        const val = el.value.toLowerCase();
        return {
          value: val,
          link: links.root + '/search/objects/object_type/' + encodeFilterValue(val)
        };
      });
    return value.length ? { key: 'type', value } : null;
  }
}

function getTaxonomy (resource, links) {
  const taxonomy = [];
  if (resource.data.type !== 'people' && resource.included) {
    resource.included.forEach((el) => {
      if (el.attributes.hierarchy) {
        el.attributes.hierarchy.forEach((el) => {
          taxonomy.push({
            value: el.name[0].value.toLowerCase(),
            link: links.root + '/search/objects/object_type/' + encodeFilterValue(el.name[0].value)
          });
        });
      }
    });
    return taxonomy.length
      ? {
          key: 'taxonomy',
          value: taxonomy
            .filter((el) => el.value.indexOf('<') === -1)
            .reverse()
        }
      : null;
  }
}

function getParent (resource) {
  if (getNestedProperty(resource, 'data.relationships.parent')) {
    const parent = resource.included.find((el) => {
      return el.id === resource.data.relationships.parent.data[0].id;
    });
    // a workaround to strip off (brackets) from the end of a summary.title
    // we should probably fix this in the index or make it a function
    const title = parent.attributes.summary.title;
    parent.attributes.summary.title = title.replace(/ \(.+\)/i, '');

    // if this is an object recordm then only show link if it's parent is a MPH record
    const isParentMPH = !!resource.data.attributes.grouping?.[0]['@link'].type;
    const type = resource.data.type;
    if (type === 'objects' && !isParentMPH) {
      return null;
    }

    // ! hard coded check for Daily Herald record. This parent record has a redirect to its own search collection
    // ! The link from MPH child records throws a server error
    if (parent.id === DAILY_HERALD_ID) {
      return {
        ...parent,
        links: {
          ...parent.links,
          self: 'https://collection.sciencemuseumgroup.org.uk/search/collection/daily-herald-archive'
        }
      };
    }

    return parent;
  } else {
    return null;
  }
}

function getFonds (resource) {
  let fondsID;
  let fonds;
  if (getNestedProperty(resource, 'data.relationships.fonds')) {
    fondsID = resource.data.relationships.fonds.data[0].id;
    fonds = resource.included.find((el) => el.id === fondsID);
    if (fonds) {
      return {
        id: fondsID,
        link: fonds.links.self,
        summary_title: fonds.attributes.summary.title
      };
    }
  }
  return null;
}

function getFondsFact (resource) {
  const fonds = getFonds(resource);
  if (fonds) {
    return {
      key: 'part of archive',
      value: fonds.summary_title,
      link: '#archive-block'
    };
  } else {
    return null;
  }
}

function getImages (data, description) {
  let images = [];
  // console.log('-----');
  if (Array.isArray(data.attributes.multimedia)) {
    images = data.attributes.multimedia.map((e) => {
      if (e['@processed']) {
        const img = {
          large: getNestedProperty(e, '@processed.large.location'),
          medium: getNestedProperty(e, '@processed.medium.location'),
          card: getNestedProperty(e, '@processed.large_thumbnail.location'),
          thumb: getNestedProperty(e, '@processed.small_thumbnail.location'),
          zoom: getNestedProperty(e, '@processed.zoom.location'),
          author: e.author
        };
        // if (e['@admin'].id === 'media-165695') {
        //   console.log(e);
        // }
        if (e.credit && e.credit.value) {
          img.credit = e.credit.value;
          // don't show a credit line if same as copyright line
          if (
            e.legal &&
            e.legal.rights &&
            e.legal.rights[0] &&
            e.credit.value === e.legal.rights[0].copyright
          ) {
            img.credit = '';
          }
        }
        if (e.legal) {
          img.rights = formatLicense(e.legal.rights[0]);
        }

        img.title = e.title
          ? e.title.find((el) => el.type === 'caption').value ||
            data.attributes.summary.title
          : data.attributes.summary.title;

        img.caption = e.title
          ? e.title.find((el) => el.type === 'caption').value || ''
          : '';

        return img;
      } else {
        return null;
      }
    });
  }
  return images.filter(Boolean);
}

function formatLicense (rights) {
  let formatted;
  let cc;
  let ccurl;
  let image;
  if (rights && rights.licence) {
    Object.keys(licenses).forEach((el) => {
      if (rights.licence.match(el)) {
        formatted = rights.licence.replace(el, licenses[el].text);
        image = licenses[el].image;
        ccurl = licenses[el].url;
        cc = true;
      }
    });
  }
  if (rights && rights.copyright === 'unknown') {
    rights.copyright = 'Copyright holder unknown';
  }
  const copyright = rights ? rights?.copyright : '';
  return {
    details: copyright,
    licence: rights?.licence,
    usage_terms: formatted,
    cc,
    ccurl,
    image
  };
}

// function keyMap (key) {
//   const mappings = {
//     credit_line: 'credit',
//     legal_status: 'status',
//     rights: '?'
//   };
//   return mappings[key] || key;
// }

// used to check if *any* of the child records on a SPH page have images
function doChildRecordsHaveImages (childRecords) {
  const childRecordsHaveImages = childRecords.some((child) => child.hasImage);
  return childRecordsHaveImages;
}

function getChildRecords (
  data,
  links,
  depth = 0,
  parentTitle = null,
  parentId = null,
  parentAccessionNumber = null
) {
  // transforms elastic search call for child records on a single (parent) object
  const childRecords = data.children || [];

  if (childRecords.length === 0) {
    return [];
  }

  return childRecords.map((record) => {
    const description = getDescription(record.data);
    const title = getChildTitle(record.data);
    const links = record.data.attributes.links;
    const detailsArr = getChildRecordDetails(record, links);
    const details = detailsArr.filter((item) => item !== null);
    const images = getImages(record.data, description);
    const inProduction = Boolean(record.data.inProduction);
    const creation = record.data.attributes.creationDate?.[0].value;
    const category = getCategory(record.data, links);
    const uid = getUID(record.data);
    const accessionNumber = getAccession(record.data).value;
    // TODO: add record type to nested children

    let children = [];

    // used to show no image placeholders at all if none of the images have an image
    const hasImage = !!images.length;
    const hasMultipleImages = images.length > 1;
    const priority = isPriorityCard(childRecords, record, description);
    if (
      record.data.attributes &&
      record.data.attributes.children &&
      record.data.attributes.children.length > 0
    ) {
      // recursive function for nested child records, passes in values for access to parent values
      children = getChildRecords(
        record.data.attributes,
        links,
        depth + 1,
        title,
        uid,
        accessionNumber
      );
    }

    const figcaption =
      description?.primary?.initialDescription?.[0] ||
      description?.web?.initialDescription?.[0] ||
      title;

    const result = {
      uid,
      record,
      // groupingType,
      description,
      title,
      figcaption,
      details,
      // details: groupingType === 'SPH' ? details : null,
      images,
      inProduction,
      // link: groupingType === 'MPH' ? link : null,
      links,
      children,
      creation,
      category,
      hasImage,
      hasMultipleImages,
      parentId,
      parentTitle,
      priority,
      parentAccessionNumber
    };
    return result;
  });
}

function getChildTitle (data) {
  let primaryTitle;
  if (data.attributes && data.attributes.title) {
    const { title } = data.attributes;
    const primaryItem = title.find((item) => item.primary === true);
    if (primaryItem) {
      primaryTitle = primaryItem.value;
    } else if (title.length > 0) {
      // Fallback to the first item's value if no primary item is found
      primaryTitle = title[0].value;
    }
  } else if (data.attributes && data.attributes.summary) {
    const { summary } = data.attributes;
    primaryTitle = summary.title;
  }
  return primaryTitle;
}

function getChildRecordDetails (record, links) {
  // console.log(links.self);
  const identifier = getAccession(record.data);
  const materials = getMaterials(record.data);
  const measurements = getMeasurements(record.data);
  const name = getObjectType(record.data, links);
  return [measurements, materials, identifier, name];
}

// gets data for group curatorial grouping display box
function getGroupDisplayData (resource) {
  const { grouping = [] } = resource.data.attributes;
  const result =
    grouping &&
    grouping
      .map((group) => {
        if (group?.['@link']?.type === 'MG') {
          return {
            title: group?.summary?.title,
            uid: group?.['@admin']?.uid
          };
        }
        return undefined;
      })
      .filter((item) => item !== undefined);

  return result.length > 0 ? result : null;
}
function getResourceGroupingType (resource) {
  const { groupingType } = resource?.data?.record || {};
  return groupingType;
}

function getCounts (resource) {
  const counts = resource?.counts?.['direct-descendants'];
  return counts;
}

// if resolves to true on a part record, allows for special styling
function isPriorityCard (childRecords, record, description) {
  if (
    !description ||
    !description.primary ||
    !description.primary.initialDescription
  ) {
    return false;
  }

  const { primary } = description;
  const singleChildRecord = childRecords.length === 1;
  const singleChildWebDescription =
    childRecords.filter(
      (child) =>
        child.data.attributes.description?.web && child.data.attributes.web
    ).length === 1;
  const boosted = !!record.data.attributes.boost;
  const primaryDescriptionLength =
    primary?.initialDescription?.[0]?.split(/\s+/).length > 100;

  return (
    singleChildRecord ||
    boosted ||
    primaryDescriptionLength ||
    singleChildWebDescription
  );
}

function buildDublinCore (resource, type, title, date, description) {
  const data = resource.data;
  const dc = { title };

  // DC.type — DCMI Type Vocabulary
  switch (type) {
    case 'objects': dc.type = 'PhysicalObject'; break;
    case 'people': dc.type = 'Agent'; break;
    case 'documents': dc.type = 'Text'; break;
    case 'group': dc.type = 'Collection'; break;
  }

  // DC.date
  if (date) {
    dc.date = date;
  }

  // DC.identifier — accession number
  const identifiers = data.attributes && data.attributes.identifier;
  if (identifiers) {
    identifiers.forEach(function (el) {
      if (el.type === 'accession number') {
        dc.identifier = el.value;
      }
    });
  }

  // DC.description — plain text, truncated
  const descText = extractDescriptionText(description);
  if (descText) {
    dc.description = descText.length > 200 ? descText.substring(0, 197) + '...' : descText;
  }

  // DC.creator — makers (objects/documents only)
  if (type === 'objects' || type === 'documents') {
    const makers = getValues.getMakers(resource);
    if (makers && makers.length) {
      const names = makers
        .filter(function (m) { return m.value && !m.value.match(/^unknown|^unidentified|^unattributed/i); })
        .map(function (m) { return m.value; });
      if (names.length) {
        dc.creator = names.join(', ');
      }
    }
  }

  // DC.subject — category name
  const category = getNestedProperty(data, 'attributes.category.0.name');
  if (category) {
    dc.subject = category;
  }

  // DC.format — materials (objects only)
  if (type === 'objects') {
    const materialData = data.attributes && data.attributes.material;
    if (materialData && materialData.length) {
      dc.format = materialData.map(function (m) { return m.value; }).join(', ');
    }
  }

  // DC.rights — catalogue data rights (not image rights)
  dc.rights = 'The Board of Trustees of the Science Museum';

  // DC.relation — Wikidata sameAs (people only)
  if (type === 'people') {
    const wikidataUrl = normaliseWikidata.getUrl(data.wikidata);
    if (wikidataUrl) {
      dc.relation = wikidataUrl;
    }

    // DC.description override for people — use occupation
    const occupation = getNestedProperty(data, 'attributes.occupation');
    if (occupation && occupation.length) {
      const occText = occupation.map(function (o) { return o.value; }).join(', ');
      dc.description = occText;
    }
  }

  // DC.publisher — always Science Museum Group
  dc.publisher = 'Science Museum Group';

  return dc;
}

// sorting the Archive document tree and child archives
function sortTree (tree) {
  if (!tree || !tree.children) {
    return tree;
  }
  const treeChildren = [...tree?.children];
  // Check if there are children to sort
  if (!treeChildren || treeChildren.length === 0) {
    return tree;
  }

  treeChildren.sort(
    (a, b) => extractNumber(a.identifier) - extractNumber(b.identifier)
  );

  // Recursively sort each child's children
  const sortedChildren = treeChildren.map((child) => {
    if (child.children && child.children.length > 0) {
      return sortTree({ ...child });
    } else {
      return child;
    }
  });

  return { ...tree, children: sortedChildren }; // Return the tree with sorted children
}

// to extract the number from archive tree identifier
function extractNumber (archiveIdentifier) {
  const segments = archiveIdentifier.split('/');
  const lastSegment = segments[segments.length - 1];
  return parseInt(lastSegment);
}
