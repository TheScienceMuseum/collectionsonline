// ACCESS panel on archive record pages (right-hand column).
//
// An archive record shows the panel only when its `institution` matches one
// of these entries, by institution code OR by priref (the institution's
// AdLib record number; its uid is "ap" + priref). Records on any other
// institution, or with none, show no panel.
//
// To change the wording, edit `text` and/or `linkText`. `{link}` in `text`
// marks where the linked `linkText` goes (if it is left out, the link is
// added at the end of the sentence).
module.exports = [
  {
    museum: 'Science Museum',
    institutionCode: 'GB 69',
    priref: '1',
    text: 'Contact the {link} to arrange to view archives.',
    linkText: 'Science Museum Library',
    url: 'https://www.sciencemuseum.org.uk/researchers/science-museum-library'
  },
  {
    museum: 'National Railway Museum',
    institutionCode: 'GB 756',
    priref: '18',
    text: 'Contact {link}, our library and archive at the National Railway Museum, to arrange to view archives.',
    linkText: 'Search Engine',
    url: 'https://www.railwaymuseum.org.uk/research-and-archive/plan-research-visit'
  },
  {
    museum: 'Science and Industry Museum',
    institutionCode: 'GB 422',
    priref: '20283',
    text: 'Contact the {link} at the Science and Industry Museum to arrange to view archives.',
    linkText: 'Research Centre',
    url: 'https://www.scienceandindustrymuseum.org.uk/researchers/research-and-study'
  },
  {
    museum: 'National Science and Media Museum',
    institutionCode: 'GB 1706',
    priref: '27647',
    text: 'Contact {link} at the National Science and Media Museum to arrange to view archives.',
    linkText: 'Insight: Collections and Research Centre',
    url: 'https://www.scienceandmediamuseum.org.uk/researchers/access-to-our-collection'
  }
];
