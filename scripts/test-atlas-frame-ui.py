"""Serve locally on port 8124. Check the printed map edges and captions."""
import base64
import os
from playwright.sync_api import sync_playwright, expect


def check_frame(canvas):
    # Sample both sides of the seam. A continuous frame should carry the
    # calendar's side rails up the canvas without shrinking the actual SVG.
    image = base64.b64encode(canvas.screenshot()).decode()
    return canvas.evaluate("""async (canvas, image) => {
        const rect = canvas.getBoundingClientRect();
        const row = canvas.nextElementSibling.getBoundingClientRect();
        const src = new Image();
        src.src = "data:image/png;base64," + image;
        await src.decode();
        const buffer = document.createElement("canvas");
        buffer.width = src.width;
        buffer.height = src.height;
        const ctx = buffer.getContext("2d");
        ctx.drawImage(src,0,0);
        const frame = getComputedStyle(canvas.closest(".season-map")).backgroundColor.match(/[0-9]+/g);
        const matches = (x,y) => {
            // The zoom toolbar casts a faint shadow on the top right.
            const pixel = ctx.getImageData(x,y,1,1).data;
            return frame.every((value,i) => Math.abs(pixel[i] - value) <= 3);
        };
        const x = [row.left - rect.left - 1, row.right - rect.left];
        return rect.bottom === row.top && x.every(side =>
            [20,src.height/2,src.height-5].every(y => matches(side,y)));
    }""", image)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    errors = []
    for width, size in [(320,(296,315)), (375,(351,315)), (412,(388,315)), (1280,(1120,425))]:
        page = browser.new_page(viewport={"width":width, "height":850}, reduced_motion="reduce")
        page.route("https://**", lambda request: request.abort())
        page.on("pageerror", lambda e: errors.append(str(e)))
        q = page.locator
        canvas = q(".atlas-canvas")
        svg = canvas.locator("svg")
        for year in (1926,1935,1945,1955,1965,1975,1989):
            page.goto(f"http://127.0.0.1:8124/#season={year}&archiveTeam=GB")
            q(".atlas-year").filter(has_text=str(year)).wait_for()
            q(".route-pin.selected").wait_for()
            page.evaluate("document.fonts.ready")
            assert svg.bounding_box() == canvas.bounding_box()
            box = svg.bounding_box()
            assert (box["width"], box["height"]) == size, box
            if not check_frame(canvas):
                errors.append((year,width,"map and calendar edges"))
            if not canvas.evaluate("""c => c.querySelector('.atlas-year').getBoundingClientRect().bottom
                                         < c.querySelector('.atlas-context').getBoundingClientRect().top"""):
                errors.append((year,width,"year overlaps location"))
            if width in (320,412) and year == 1975:
                q(".season-calendar button.cell").first.click()
                expect(q(".atlas-context")).to_have_text("Milwaukee")
                stadium = svg.locator("text").filter(has_text="Milwaukee County Stadium")
                expect(stadium).to_be_visible()
                venue = stadium.bounding_box()
                tools = q(".atlas-zoom").bounding_box()
                if venue["x"] + venue["width"] > tools["x"] and venue["y"] < tools["y"] + tools["height"]:
                    errors.append((year,width,"stadium overlaps toolbar"))
                city = svg.locator("text").filter(has_text="Bloomington")
                expect(city).to_be_visible()
                label = q(".atlas-context").bounding_box()
                if city.bounding_box()["y"] <= label["y"] + label["height"]:
                    errors.append((year,width,"Bloomington overlaps Milwaukee"))
        page.close()
    browser.close()
    assert not errors, errors
    print("Printed map dimensions, edges and captions passed at four widths")
