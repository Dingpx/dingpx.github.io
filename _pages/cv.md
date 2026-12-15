---
layout: archive
title: "CV"
permalink: /cv/
author_profile: true
redirect_from:
  - /resume
---

{% include base_path %}

### Education

{% assign degrees = site.data.home_experience.timeline | where: "type", "education" | reverse %}
<ul>
{% for degree in degrees %}
  <li>
    {{ degree.role | escape }}{% if degree.group %} · {{ degree.group | escape }}{% endif %}{% if degree.date %} ({{ degree.date }}{% if degree.end %}–{{ degree.end }}{% endif %}){% endif %}<br>
    {% for key in degree.organizations %}
      {% assign school = site.data.home_experience.organizations[key] %}
      {% unless forloop.first %} &amp; {% endunless %}<a href="{{ school.url }}">{{ school.name | escape }}</a>
    {% endfor %}
  </li>
{% endfor %}
</ul>

### Awards & Honors

* National Scholarship for Ph.D. Students, Zhejiang University, 2020
* First Prize Scholarship, Wuhan University, 2018
* Third Prize of [Citi Financial Innovation Application Competition](http://www.citigroup.com/china/csts/EducationProgram/AboutEducation_CFCcn.html), 2017

