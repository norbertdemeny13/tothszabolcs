const locationInput = document.querySelector("#event-location");
const locationList = document.querySelector("#location-results");
const locationMap = document.querySelector(".location-map");
const locationFrame = locationMap?.querySelector("iframe");
const locationLink = locationMap?.querySelector("a");

if (locationInput && locationList) {
  let places = [];
  let activeIndex = -1;
  let selectedText = "";
  let searchTimer = 0;
  let searchRequest = null;

  function placeLabel(place) {
    const address = place.address || {};
    const street = [address.house_number, address.road || address.pedestrian].filter(Boolean).join(" ");
    const city = address.city || address.town || address.village || address.municipality || "";
    const area = [address.postcode, city].filter(Boolean).join(" ");
    const name = place.name || "";
    const parts = [name, street, area, address.country].filter((part, index, all) => part && part !== all[index - 1]);
    return parts.join(", ") || place.display_name || "";
  }

  function placeDetail(place, label) {
    const address = place.address || {};
    const street = [address.house_number, address.road || address.pedestrian].filter(Boolean).join(" ");
    const city = address.city || address.town || address.village || address.municipality || "";
    const detail = [street, city, address.country].filter(Boolean).join(", ");
    return detail && detail !== label ? detail : "";
  }

  function closeList() {
    locationList.hidden = true;
    locationList.innerHTML = "";
    locationInput.setAttribute("aria-expanded", "false");
    locationInput.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  }

  function hideMap() {
    if (!locationMap) return;
    locationMap.hidden = true;
    if (locationFrame) locationFrame.removeAttribute("src");
  }

  function showMap(place) {
    if (!locationMap || !locationFrame || !locationLink) return;
    const query = `${place.lat},${place.lon}`;
    const lang = document.documentElement.lang === "hu" ? "hu" : "ro";
    locationFrame.src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=16&hl=${lang}&output=embed`;
    locationLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    locationMap.hidden = false;
  }

  function setActive(index) {
    const options = [...locationList.querySelectorAll("[role='option']")];
    if (!options.length) return;
    activeIndex = (index + options.length) % options.length;
    options.forEach((option, optionIndex) => {
      const selected = optionIndex === activeIndex;
      option.setAttribute("aria-selected", selected ? "true" : "false");
      if (selected) option.scrollIntoView({ block: "nearest" });
    });
    locationInput.setAttribute("aria-activedescendant", options[activeIndex].id);
  }

  function choose(place) {
    const label = placeLabel(place);
    locationInput.value = label;
    selectedText = label;
    closeList();
    showMap(place);
  }

  function renderPlaces(results) {
    places = results;
    locationList.innerHTML = "";
    if (!results.length) {
      const empty = document.createElement("li");
      empty.className = "location-empty";
      empty.textContent = window.t("form.locationEmpty");
      locationList.append(empty);
      locationList.hidden = false;
      locationInput.setAttribute("aria-expanded", "true");
      activeIndex = -1;
      return;
    }

    results.forEach((place, index) => {
      const label = placeLabel(place);
      const detail = placeDetail(place, label);
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.id = `location-option-${index}`;
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", "false");
      const name = document.createElement("span");
      name.className = "place-name";
      name.textContent = place.name || label;
      button.append(name);
      if (detail) {
        const address = document.createElement("span");
        address.className = "place-address";
        address.textContent = detail;
        button.append(address);
      }
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => choose(place));
      item.append(button);
      locationList.append(item);
    });

    locationList.hidden = false;
    locationInput.setAttribute("aria-expanded", "true");
    setActive(0);
  }

  async function searchPlaces(query) {
    searchRequest?.abort();
    searchRequest = new AbortController();
    const lang = document.documentElement.lang === "hu" ? "hu" : "ro";
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "6");
    url.searchParams.set("q", query);
    url.searchParams.set("accept-language", lang);
    url.searchParams.set("viewbox", "16.1,48.6,29.8,43.6");
    try {
      const response = await fetch(url, {
        signal: searchRequest.signal,
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("search failed");
      const results = await response.json();
      if (locationInput.value.trim() !== query) return;
      renderPlaces(Array.isArray(results) ? results.slice(0, 6) : []);
    } catch (error) {
      if (error.name === "AbortError") return;
      renderPlaces([]);
    }
  }

  locationInput.addEventListener("input", () => {
    const query = locationInput.value.trim();
    if (query !== selectedText) hideMap();
    window.clearTimeout(searchTimer);
    if (query.length < 3) {
      closeList();
      return;
    }
    searchTimer = window.setTimeout(() => searchPlaces(query), 400);
  });

  locationInput.addEventListener("keydown", (event) => {
    const open = !locationList.hidden && places.length > 0;
    if (event.key === "ArrowDown" && open) {
      event.preventDefault();
      setActive(activeIndex + 1);
    } else if (event.key === "ArrowUp" && open) {
      event.preventDefault();
      setActive(activeIndex - 1);
    } else if (event.key === "Enter" && open && places[activeIndex]) {
      event.preventDefault();
      choose(places[activeIndex]);
    } else if (event.key === "Escape") {
      closeList();
    }
  });

  locationInput.addEventListener("blur", () => {
    window.setTimeout(closeList, 120);
  });

  document.addEventListener("languagechange", () => {
    const query = locationInput.value.trim();
    if (!locationList.hidden && query.length >= 3 && query !== selectedText) searchPlaces(query);
  });
}
